// Estado global da plataforma, salvo automaticamente no IndexedDB do aparelho (via idb-keyval).
import { del, get, set } from 'idb-keyval';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import exemplos from '../data/questoes-exemplo.json';
import { adiarDia, gerarCronograma, replanejar } from '../lib/cronograma';
import {
  VERSAO, dadosIniciais, migrarDados, type ConfigDiscursiva, type ConfigSimulado, type Dados, type SimuladoEmAndamento
} from '../lib/dados';
import { hoje } from '../lib/datas';
import { edital, idDispositivo, rotuloArtigo } from '../lib/edital';
import { novoCartao, revisar, type Qualidade } from '../lib/sm2';
import type {
  DiaPlano, FaseCronograma, Flashcard, Letra, Noticia, Questao, RedacaoDiscursiva, ResultadoSimulado, StatusArtigo, Tentativa
} from '../lib/types';

export const QUESTOES_EXEMPLO = exemplos as unknown as Questao[];

export type { ConfigDiscursiva, ConfigSimulado, Dados, SimuladoEmAndamento } from '../lib/dados';

interface Acoes {
  gerarPlano: () => void;
  definirFases: (fases: FaseCronograma[]) => void;
  marcarChecklist: (id: string, feito: boolean) => void;
  definirConfigSimulado: (c: Partial<ConfigSimulado>) => void;
  definirConfigDiscursiva: (c: Partial<ConfigDiscursiva>) => void;
  atualizarDia: (data: string, mudanca: Partial<DiaPlano>) => void;
  atualizarSessao: (data: string, sessaoId: string, mudanca: Partial<DiaPlano['sessoes'][number]>) => void;
  marcarDia: (data: string, feito: boolean) => void;
  adiar: (data: string) => string | undefined;
  definirStatusArtigo: (id: string, status: StatusArtigo) => void;
  definirTextoArtigo: (id: string, texto: string) => void;
  adicionarExtra: (lei: string, topico: string, ref: string) => void;
  removerExtra: (id: string) => void;
  responder: (q: Questao, marcada: Letra) => boolean;
  importarQuestoes: (qs: Questao[]) => number;
  removerQuestaoImportada: (id: string) => void;
  definirOcultarExemplos: (v: boolean) => void;
  iniciarSimulado: (s: SimuladoEmAndamento) => void;
  atualizarSimulado: (m: Partial<SimuladoEmAndamento>) => void;
  finalizarSimulado: (r: ResultadoSimulado) => void;
  descartarSimulado: () => void;
  salvarRedacao: (r: RedacaoDiscursiva) => void;
  removerRedacao: (id: string) => void;
  adicionarFlashcard: (c: Omit<Flashcard, 'id' | 'ef' | 'intervalo' | 'repeticoes' | 'proxima' | 'criadoEm'> & { id?: string }) => boolean;
  importarFlashcards: (cs: Partial<Flashcard>[]) => number;
  revisarFlashcard: (id: string, q: Qualidade) => void;
  removerFlashcard: (id: string) => void;
  salvarNoticia: (n: Noticia) => void;
  removerNoticia: (id: string) => void;
  definirNotaTopico: (topico: string, texto: string) => void;
  registrarEstudo: () => void;
  restaurarBackup: (d: Partial<Dados>) => void;
  apagarTudo: () => void;
}

export type Estado = Dados & Acoes;


// Adaptador IndexedDB para o persist do Zustand. Se o IndexedDB falhar (modo privado), cai para localStorage.
const armazenamento: StateStorage = {
  getItem: async (k) => {
    try { return (await get(k)) ?? null; } catch { try { return localStorage.getItem(k); } catch { return null; } }
  },
  setItem: async (k, v) => {
    try { await set(k, v); } catch { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } }
  },
  removeItem: async (k) => {
    try { await del(k); } catch { try { localStorage.removeItem(k); } catch { /* ignore */ } }
  }
};

function comEstudo(dias: string[]): string[] {
  const h = hoje();
  return dias.includes(h) ? dias : [...dias, h];
}

export const useStore = create<Estado>()(
  persist(
    (setS, getS) => ({
      ...dadosIniciais(),

      gerarPlano: () => setS((s) => ({ plano: gerarCronograma(edital, { fases: s.fases }) })),
      // Muda as datas das fases e regera o cronograma sem perder os dias já feitos.
      definirFases: (fases) => setS((s) => ({ fases, plano: replanejar(s.plano, fases) })),
      marcarChecklist: (id, feito) =>
        setS((s) => ({ checklistVunesp: { ...s.checklistVunesp, [id]: feito }, diasEstudados: feito ? comEstudo(s.diasEstudados) : s.diasEstudados })),
      definirConfigSimulado: (c) => setS((s) => ({ configSimulado: { ...s.configSimulado, ...c } })),
      definirConfigDiscursiva: (c) => setS((s) => ({ configDiscursiva: { ...s.configDiscursiva, ...c } })),

      atualizarDia: (data, mudanca) =>
        setS((s) => ({ plano: s.plano.map((d) => (d.data === data ? { ...d, ...mudanca } : d)) })),

      atualizarSessao: (data, sessaoId, mudanca) =>
        setS((s) => {
          const plano = s.plano.map((d) =>
            d.data === data ? { ...d, sessoes: d.sessoes.map((x) => (x.id === sessaoId ? { ...x, ...mudanca } : x)) } : d
          );
          return { plano, diasEstudados: mudanca.feita ? comEstudo(s.diasEstudados) : s.diasEstudados };
        }),

      marcarDia: (data, feito) =>
        setS((s) => ({
          plano: s.plano.map((d) => (d.data === data ? { ...d, feito, sessoes: d.sessoes.map((x) => ({ ...x, feita: feito })) } : d)),
          diasEstudados: feito ? comEstudo(s.diasEstudados) : s.diasEstudados
        })),

      adiar: (data) => {
        const { plano, descartado } = adiarDia(getS().plano, data);
        setS({ plano });
        return descartado;
      },

      definirStatusArtigo: (id, status) =>
        setS((s) => ({
          artigos: { ...s.artigos, [id]: { ...s.artigos[id], status, atualizadoEm: hoje() } },
          diasEstudados: status !== 'nao_lido' ? comEstudo(s.diasEstudados) : s.diasEstudados
        })),

      definirTextoArtigo: (id, texto) =>
        setS((s) => ({ artigos: { ...s.artigos, [id]: { ...s.artigos[id], status: s.artigos[id]?.status ?? 'nao_lido', texto } } })),

      adicionarExtra: (lei, topico, ref) =>
        setS((s) => {
          const id = idDispositivo(lei, ref);
          if (s.extras.some((e) => e.id === id)) return {};
          return { extras: [...s.extras, { id, lei, topico, ref, rotulo: rotuloArtigo(ref), extra: true }] };
        }),

      removerExtra: (id) => setS((s) => ({ extras: s.extras.filter((e) => e.id !== id) })),

      responder: (q, marcada) => {
        const correta = marcada === q.gabarito;
        setS((s) => {
          const t: Tentativa = { data: hoje(), marcada, correta };
          const tentativas = { ...s.tentativas, [q.id]: [...(s.tentativas[q.id] ?? []), t] };
          let flashcards = s.flashcards;
          // Questão errada vira flashcard automaticamente (uma vez só).
          if (!correta && !flashcards.some((c) => c.origem === 'questao' && c.ref === q.id)) {
            flashcards = [...flashcards, novoCartao({
              frente: `${q.enunciado}\n\nQual é a alternativa correta?`,
              verso: `${q.gabarito}) ${q.alternativas[q.gabarito]}\n\n${q.explicacao_conceito}\n\n${q.fundamento_por_alternativa[q.gabarito]?.texto_legal ?? ''}`.trim(),
              origem: 'questao', ref: q.id, materia: q.materia
            }, hoje())];
          }
          return { tentativas, flashcards, diasEstudados: comEstudo(s.diasEstudados) };
        });
        return correta;
      },

      importarQuestoes: (qs) => {
        setS((s) => {
          const mapa = new Map(s.questoesImportadas.map((q) => [q.id, q]));
          for (const q of qs) mapa.set(q.id, q);
          return { questoesImportadas: [...mapa.values()] };
        });
        return qs.length;
      },

      removerQuestaoImportada: (id) => setS((s) => ({ questoesImportadas: s.questoesImportadas.filter((q) => q.id !== id) })),
      definirOcultarExemplos: (v) => setS({ ocultarExemplos: v }),

      iniciarSimulado: (sim) => setS({ simuladoAtual: sim }),
      atualizarSimulado: (m) => setS((s) => (s.simuladoAtual ? { simuladoAtual: { ...s.simuladoAtual, ...m } } : {})),
      finalizarSimulado: (r) =>
        setS((s) => {
          // Registra as respostas do simulado também no histórico de cada questão (alimenta o caderno de erros).
          const tentativas = { ...s.tentativas };
          const banco = new Map(bancoQuestoes(s).map((q) => [q.id, q]));
          let flashcards = s.flashcards;
          for (const id of r.questoes) {
            const q = banco.get(id);
            const marcada = r.respostas[id];
            if (!q || !marcada) continue;
            const correta = marcada === q.gabarito;
            tentativas[id] = [...(tentativas[id] ?? []), { data: r.data, marcada, correta }];
            if (!correta && !flashcards.some((c) => c.origem === 'questao' && c.ref === id)) {
              flashcards = [...flashcards, novoCartao({
                frente: `${q.enunciado}\n\nQual é a alternativa correta?`,
                verso: `${q.gabarito}) ${q.alternativas[q.gabarito]}\n\n${q.explicacao_conceito}`,
                origem: 'questao', ref: id, materia: q.materia
              }, hoje())];
            }
          }
          return {
            simulados: [...s.simulados, r], simuladoAtual: undefined, tentativas, flashcards,
            diasEstudados: comEstudo(s.diasEstudados)
          };
        }),
      descartarSimulado: () => setS({ simuladoAtual: undefined }),

      salvarRedacao: (r) =>
        setS((s) => ({
          redacoes: s.redacoes.some((x) => x.id === r.id) ? s.redacoes.map((x) => (x.id === r.id ? r : x)) : [...s.redacoes, r],
          diasEstudados: comEstudo(s.diasEstudados)
        })),
      removerRedacao: (id) => setS((s) => ({ redacoes: s.redacoes.filter((r) => r.id !== id) })),

      adicionarFlashcard: (c) => {
        const s = getS();
        if (c.ref && s.flashcards.some((x) => x.ref === c.ref && x.origem === c.origem)) return false;
        setS({ flashcards: [...s.flashcards, novoCartao(c, hoje())] });
        return true;
      },
      importarFlashcards: (cs) => {
        const validos = cs.filter((c) => c.frente && c.verso);
        setS((s) => ({
          flashcards: [
            ...s.flashcards,
            ...validos.map((c) => novoCartao({ ...c, frente: c.frente!, verso: c.verso!, origem: c.origem ?? 'manual' }, hoje()))
          ]
        }));
        return validos.length;
      },
      revisarFlashcard: (id, q) =>
        setS((s) => ({
          flashcards: s.flashcards.map((c) => (c.id === id ? revisar(c, q, hoje()) : c)),
          diasEstudados: comEstudo(s.diasEstudados)
        })),
      removerFlashcard: (id) => setS((s) => ({ flashcards: s.flashcards.filter((c) => c.id !== id) })),

      salvarNoticia: (n) =>
        setS((s) => ({ noticias: s.noticias.some((x) => x.id === n.id) ? s.noticias.map((x) => (x.id === n.id ? n : x)) : [n, ...s.noticias] })),
      removerNoticia: (id) => setS((s) => ({ noticias: s.noticias.filter((n) => n.id !== id) })),

      definirNotaTopico: (topico, texto) => setS((s) => ({ notasTopico: { ...s.notasTopico, [topico]: texto } })),
      registrarEstudo: () => setS((s) => ({ diasEstudados: comEstudo(s.diasEstudados) })),

      // Backups antigos (versão 1) passam pela mesma migração do IndexedDB.
      restaurarBackup: (d) => setS({ ...migrarDados(d, d.versao ?? 1), simuladoAtual: undefined }),
      apagarTudo: () => {
        const ini = dadosIniciais();
        setS({ ...ini, plano: gerarCronograma(edital, { fases: ini.fases }) });
      }
    }),
    {
      name: 'oj-tjsp-dados',
      version: VERSAO,
      storage: createJSONStorage(() => armazenamento),
      // Dados salvos por versões anteriores são migrados ao abrir o app (o progresso é preservado).
      migrate: (salvo, versao) => migrarDados(salvo, versao) as unknown as Estado,
      // Só os dados são salvos (as funções não).
      partialize: (s) => extrairDados(s) as unknown as Estado
    }
  )
);

export function extrairDados(s: Dados): Dados {
  return {
    versao: VERSAO, plano: s.plano, fases: s.fases, artigos: s.artigos, extras: s.extras, questoesImportadas: s.questoesImportadas,
    ocultarExemplos: s.ocultarExemplos, tentativas: s.tentativas, simulados: s.simulados, simuladoAtual: s.simuladoAtual,
    redacoes: s.redacoes, flashcards: s.flashcards, noticias: s.noticias, notasTopico: s.notasTopico, diasEstudados: s.diasEstudados,
    checklistVunesp: s.checklistVunesp, configSimulado: s.configSimulado, configDiscursiva: s.configDiscursiva
  };
}

/** Banco de questões ativo: exemplos (se não ocultos) + importadas (importadas substituem exemplos de mesmo id). */
export function bancoQuestoes(s: Pick<Dados, 'questoesImportadas' | 'ocultarExemplos'>): Questao[] {
  const mapa = new Map<string, Questao>();
  if (!s.ocultarExemplos) for (const q of QUESTOES_EXEMPLO) mapa.set(q.id, q);
  for (const q of s.questoesImportadas) mapa.set(q.id, q);
  return [...mapa.values()];
}

export function useBanco(): Questao[] {
  const imp = useStore((s) => s.questoesImportadas);
  const oc = useStore((s) => s.ocultarExemplos);
  return useMemo(() => bancoQuestoes({ questoesImportadas: imp, ocultarExemplos: oc }), [imp, oc]);
}
