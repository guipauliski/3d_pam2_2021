// Geração automática do cronograma diário (2 h/dia) por fases, e remanejamento de dias.
//
// Fases (datas editáveis em Cronograma → Fases):
// 1. Núcleo do mandado (05/12–20/12): CPC 149–155, 238–275, 830–846, 870–875; CPP 218–225, 240–250, 283–303, 351–372;
//    Res. CNJ 354; LEF; NSCGJ Cap. VII.
// 2. Resto do Bloco II (21/12–31/01): rodízio ponderado pelas questões projetadas e pela incidência 2023/2024.
//    Constitucional e Administrativo começam primeiro e voltam com frequência (poucos tópicos, peso alto).
// 3. Simulados e revisão (01/02–13/03): simulado completo todo domingo e revisão das faixas que mais caem.
// Discursiva: 2 respostas por semana (quarta e domingo) entre as datas da fase "discursiva".
// Português (20 min) e Conhecimentos Gerais (20 min) todos os dias de estudo, do começo ao fim.
//
// Dia de estudo: S1 e S2 = dois tópicos do Bloco II (40 min cada) · S3 Português 20 min · S4 Gerais 20 min.
// Quarta com discursiva: S3 vira a resposta cronometrada (40 min).
// Domingo (fases 1 e 2): revisão semanal. Sábado das semanas ímpares (fases 1 e 2): simulado completo.
import { diaDaSemana, diferencaDias, somarDias } from './datas';
import { edital as editalPadrao, materiaPorId, resumoArtigos, topicoPorId } from './edital';
import { MATERIAS_RAIOX, faixasDaMateria, materiaRaioX, nomeCurto, pesoIncidenciaTopico, totalFaixa } from './incidencia';
import type { DiaPlano, Edital, FaseCronograma, IdFase, Sessao, Topico } from './types';

export interface OpcoesCronograma {
  fases?: FaseCronograma[];
  /** Tópicos já estudados (dias concluídos que serão mantidos): vão para o fim da fila. */
  jaVistos?: Set<string>;
}

/** Tópicos do núcleo do mandado, na ordem de estudo (intercalando CPC, CPP, NSCGJ e Leg. Especial). */
export const NUCLEO_MANDADO: string[][] = [
  ['cpc-12', 'cpc-13', 'cpc-14', 'cpc-08', 'cpc-19', 'cpc-20', 'cpc-21'],
  ['cpp-08', 'cpp-06', 'cpp-07', 'cpp-05', 'cpp-04'],
  ['ns-cap7-1', 'ns-cap7-2', 'ns-cap7-3', 'ns-cap7-4', 'ns-cap7-5', 'ns-cap7-6', 'ns-cap7-7', 'ns-cap7-8'],
  ['le-02', 'le-01']
];

export function fasesPadrao(e: Edital = editalPadrao): FaseCronograma[] {
  return e.fasesCronograma.map((f) => ({ ...f }));
}

export function fase(fases: FaseCronograma[], id: IdFase): FaseCronograma {
  return fases.find((f) => f.id === id) ?? fasesPadrao().find((f) => f.id === id)!;
}

/** Valida as datas das fases. Devolve a lista de problemas (vazia = ok). */
export function validarFases(fases: FaseCronograma[]): string[] {
  const erros: string[] = [];
  for (const f of fases) if (!f.inicio || !f.fim || f.inicio > f.fim) erros.push(`${f.nome}: a data de início deve ser antes do fim.`);
  const n = fase(fases, 'nucleo'), b = fase(fases, 'blocoII'), s = fase(fases, 'simulados');
  if (n.fim >= b.inicio) erros.push('O núcleo do mandado deve terminar antes do resto do Bloco II.');
  if (b.fim >= s.inicio) erros.push('O resto do Bloco II deve terminar antes dos simulados.');
  if (s.fim > editalPadrao.concurso.dataProva) erros.push('Os simulados devem terminar até a véspera da prova.');
  return erros;
}

export function faseDoDia(data: string, fases: FaseCronograma[]): IdFase {
  const n = fase(fases, 'nucleo'), s = fase(fases, 'simulados');
  if (data >= n.inicio && data <= n.fim) return 'nucleo';
  if (data >= s.inicio) return 'simulados';
  return 'blocoII';
}

function discursivaAtiva(data: string, fases: FaseCronograma[]) {
  const d = fase(fases, 'discursiva');
  return data >= d.inicio && data <= d.fim;
}

// ---------- Filas de tópicos ----------

/** Fila circular simples (Português, núcleo). */
function filaCircular<T>(itens: T[]) {
  let i = 0;
  return () => {
    const item = itens[i % itens.length];
    const passada = Math.floor(i / itens.length) + 1;
    i++;
    return { item, passada };
  };
}

/** Coloca os tópicos já vistos no fim, mantendo a ordem relativa. */
function vistosNoFim(ts: Topico[], vistos: Set<string>) {
  return [...ts.filter((t) => !vistos.has(t.id)), ...ts.filter((t) => vistos.has(t.id))];
}

/**
 * Rodízio ponderado "suave" por matéria, com fila própria em cada matéria: quando uma matéria termina a 1ª passada,
 * ela recomeça sozinha (só pelos tópicos de maior incidência/prioritários), sem esperar as outras.
 * Bônus inicial dá a largada a algumas matérias (Constitucional e Administrativo).
 */
export function criarRodizioPorMateria(
  porMateria: Map<string, Topico[]>, pesos: Record<string, number>, bonusInicial: Record<string, number> = {}
) {
  const filas = new Map<string, Topico[]>();
  const passadas = new Map<string, number>();
  const credito = new Map<string, number>();
  for (const [m, ts] of porMateria) {
    filas.set(m, [...ts]);
    passadas.set(m, 1);
    credito.set(m, bonusInicial[m] ?? 0);
  }
  const revisao = (m: string) => {
    const ts = porMateria.get(m)!;
    const fortes = ts.filter((t) => t.prioridade || pesoIncidenciaTopico(t.id) >= 2);
    return [...(fortes.length ? fortes : ts)].sort((a, b) => pesoIncidenciaTopico(b.id) - pesoIncidenciaTopico(a.id));
  };
  return function proximo(): { topico: Topico; passada: number } | undefined {
    const ativas = [...porMateria.keys()].filter((m) => porMateria.get(m)!.length);
    if (!ativas.length) return undefined;
    const total = ativas.reduce((s, m) => s + (pesos[m] ?? 1), 0);
    let melhor = ativas[0];
    for (const m of ativas) {
      credito.set(m, credito.get(m)! + (pesos[m] ?? 1));
      if (credito.get(m)! > credito.get(melhor)!) melhor = m;
    }
    credito.set(melhor, credito.get(melhor)! - total);
    if (!filas.get(melhor)!.length) {
      passadas.set(melhor, passadas.get(melhor)! + 1);
      filas.set(melhor, revisao(melhor));
    }
    return { topico: filas.get(melhor)!.shift()!, passada: passadas.get(melhor)! };
  };
}

/** Mantido para compatibilidade: rodízio ponderado com passada global (usado no Bloco III). */
export function criarRodizio(topicos: Topico[], pesos: Record<string, number>) {
  const porMateria = new Map<string, Topico[]>();
  for (const t of topicos) {
    if (!porMateria.has(t.materia)) porMateria.set(t.materia, []);
    porMateria.get(t.materia)!.push(t);
  }
  let passada = 1;
  let filas = new Map<string, Topico[]>();
  const credito = new Map<string, number>();
  const reiniciar = () => {
    filas = new Map();
    for (const [m, ts] of porMateria) {
      const prioritarios = ts.filter((t) => t.prioridade);
      const ordem = passada === 1 || prioritarios.length === 0 ? ts : prioritarios;
      filas.set(m, [...ordem]);
      credito.set(m, 0);
    }
  };
  reiniciar();
  return function proximo(): { topico: Topico; passada: number } | undefined {
    if (porMateria.size === 0) return undefined;
    let ativas = [...filas.entries()].filter(([, f]) => f.length > 0);
    if (ativas.length === 0) {
      passada++;
      reiniciar();
      ativas = [...filas.entries()];
    }
    const total = ativas.reduce((s, [m]) => s + (pesos[m] ?? 1), 0);
    let melhor = ativas[0][0];
    for (const [m] of ativas) {
      credito.set(m, (credito.get(m) ?? 0) + (pesos[m] ?? 1));
      if ((credito.get(m) ?? 0) > (credito.get(melhor) ?? 0)) melhor = m;
    }
    credito.set(melhor, (credito.get(melhor) ?? 0) - total);
    return { topico: filas.get(melhor)!.shift()!, passada };
  };
}

// ---------- Sessões ----------

function nomeMat(id: string) {
  return materiaPorId[id]?.nome ?? id;
}

function sessaoBlocoII(data: string, n: number, t: Topico, passada: number, nucleo: boolean): Sessao {
  const artigos = resumoArtigos(t);
  return {
    id: `${data}-s${n}`, minutos: 40, tipo: passada > 1 ? 'revisao' : 'lei_seca', materia: t.materia, topico: t.id,
    titulo: `${passada > 1 ? 'Revisão' : nucleo ? 'Núcleo do mandado' : nomeMat(t.materia)} – ${artigos || t.nome}`,
    descricao: passada > 1
      ? `${passada}ª passada: ${t.nome}. Releia a lei seca (prazos, frações, listas fechadas) e refaça as questões erradas do tópico.`
      : `${t.nome}. ~25 min de lei seca no texto oficial (aba Lei seca) com teoria rápida e ~15 min de questões do tópico.`
  };
}

function sessaoCurta(data: string, n: number, t: Topico, passada: number, rotulo: string): Sessao {
  const artigos = resumoArtigos(t);
  return {
    id: `${data}-s${n}`, minutos: 20, tipo: 'teoria', materia: t.materia, topico: t.id,
    titulo: `${rotulo}${passada > 1 ? ' (revisão)' : ''}: ${t.nome}`,
    descricao: `${nomeMat(t.materia)}${artigos ? ` – ${artigos}` : ''}. 20 min: teoria rápida + questões.`
  };
}

function sessaoDiscursiva(data: string, n: number): Sessao {
  return {
    id: `${data}-s${n}`, minutos: 40, tipo: 'discursiva', titulo: 'Discursiva cronometrada',
    descricao: 'Uma resposta na aba Discursiva, com cronômetro, de preferência sobre cumprimento de mandado. Faça a autoavaliação.'
  };
}

// ---------- Gerador ----------

export function gerarCronograma(e: Edital = editalPadrao, opcoes: OpcoesCronograma = {}): DiaPlano[] {
  const fases = opcoes.fases ?? fasesPadrao(e);
  const vistos = opcoes.jaVistos ?? new Set<string>();
  const inicio = fase(fases, 'nucleo').inicio;
  const fim = fase(fases, 'simulados').fim;
  const totalDias = diferencaDias(inicio, fim) + 1;
  const blocoII = e.topicos.filter((t) => materiaPorId[t.materia]?.bloco === 'II');

  // Fase 1: núcleo do mandado, intercalando os grupos.
  const nucleoIds: string[] = [];
  for (let i = 0; i < Math.max(...NUCLEO_MANDADO.map((g) => g.length)); i++) {
    for (const g of NUCLEO_MANDADO) if (g[i]) nucleoIds.push(g[i]);
  }
  const nucleoTopicos = vistosNoFim(nucleoIds.map((id) => topicoPorId[id]).filter(Boolean), vistos);
  const proximoNucleo = filaCircular(nucleoTopicos);

  // Fase 2: resto do Bloco II, por incidência. Peso = questões projetadas + tópicos ainda não vistos (garante a 1ª passada).
  const restantes = blocoII.filter((t) => !nucleoIds.includes(t.id));
  const porMateria = new Map<string, Topico[]>();
  for (const t of restantes) {
    const m = materiaRaioX[t.materia] ?? t.materia;
    if (!porMateria.has(m)) porMateria.set(m, []);
    porMateria.get(m)!.push(t);
  }
  for (const [m, ts] of porMateria) {
    ts.sort((a, b) => pesoIncidenciaTopico(b.id) - pesoIncidenciaTopico(a.id));
    porMateria.set(m, vistosNoFim(ts, vistos));
  }
  const pesosII: Record<string, number> = {};
  for (const m of MATERIAS_RAIOX) pesosII[m.id] = m.projecao2026 + (porMateria.get(m.id)?.length ?? 0) + (['constitucional', 'administrativo'].includes(m.id) ? 2 : 0);
  const proximoII = criarRodizioPorMateria(porMateria, pesosII, { constitucional: 30, administrativo: 25 });

  // Português (ordem do edital) e Bloco III (rodízio ponderado; tópicos prioritários como EPD e Microsoft 365 primeiro).
  const proximoPt = filaCircular(e.topicos.filter((t) => t.materia === 'portugues'));
  const pesos = Object.fromEntries(e.materias.map((m) => [m.id, m.pesoEstudo]));
  const blocoIII = e.topicos.filter((t) => materiaPorId[t.materia]?.bloco === 'III');
  const proximoIII = criarRodizio([...blocoIII.filter((t) => t.prioridade), ...blocoIII.filter((t) => !t.prioridade)], pesos);

  // Fase 3: foco da revisão por matéria, ponderado pelas questões projetadas.
  const pesosRev = Object.fromEntries(MATERIAS_RAIOX.map((m) => [m.id, m.projecao2026]));
  const proximoFoco = criarRodizioPorMateria(new Map(MATERIAS_RAIOX.map((m) => [m.id, [{ id: m.id, materia: m.id, nome: m.nome }]])), pesosRev);
  const faixaRev: Record<string, number> = {};

  const plano: DiaPlano[] = [];
  let topicosDaSemana: string[] = [];

  for (let i = 0; i < totalDias; i++) {
    const data = somarDias(inicio, i);
    const semana = Math.floor(i / 7);
    const dow = diaDaSemana(data);
    const faseDia = faseDoDia(data, fases);
    const disc = discursivaAtiva(data, fases);
    const base = { data, feito: false, anotacoes: '', fase: faseDia };

    // ---------- Véspera ----------
    if (i === totalDias - 1) {
      plano.push({
        ...base, tipo: 'vespera', titulo: 'Véspera da prova',
        sessoes: [
          { id: `${data}-s1`, minutos: 60, tipo: 'revisao', titulo: 'Revisão leve', descricao: 'Checklist VUNESP (aba Mais → Checklist VUNESP) e os pontos do Cap. VII das NSCGJ. Nada de conteúdo novo.' },
          { id: `${data}-s2`, minutos: 20, tipo: 'revisao', titulo: 'Logística da prova', descricao: 'Separe documento com foto, caneta preta ou azul-escura (corpo transparente), confira o local e o horário. Durma bem.' }
        ]
      });
      continue;
    }

    // ---------- Fase 3: simulados e revisão ----------
    if (faseDia === 'simulados') {
      if (dow === 0) {
        plano.push({
          ...base, tipo: 'simulado', titulo: 'Simulado completo (domingo, como no dia da prova)',
          sessoes: [{ id: `${data}-s1`, minutos: 300, tipo: 'simulado', titulo: 'Simulado completo – 70 questões + discursiva (5 h)', descricao: 'Comece à tarde, no horário da prova. Sugestão: 3h20 na objetiva e 1h20 na discursiva.' }]
        });
        continue;
      }
      const foco = proximoFoco()!.topico.id;
      const raio = MATERIAS_RAIOX.find((m) => m.id === foco)!;
      const faixas = faixasDaMateria(foco).filter((f) => totalFaixa(f) > 0).sort((a, b) => totalFaixa(b) - totalFaixa(a));
      const k = faixaRev[foco] ?? 0;
      faixaRev[foco] = k + 2;
      const alvo = [faixas[k % faixas.length], faixas[(k + 1) % faixas.length]].filter((f, j, a) => f && a.indexOf(f) === j);
      const topicoAlvo = alvo[0]?.topicos[0];
      const pt = proximoPt();
      const s: Sessao[] = [
        { id: `${data}-s1`, minutos: 40, tipo: 'revisao', materia: topicoAlvo ? topicoPorId[topicoAlvo]?.materia : undefined, topico: topicoAlvo, titulo: `Revisão: ${raio.nome}`, descricao: `Faixas que mais caem: ${alvo.map((f) => `${nomeCurto(f)} (${totalFaixa(f)} q.)`).join(' · ')}. Releia a lei seca com foco em prazos, frações, idades e listas fechadas.` },
        { id: `${data}-s2`, minutos: 40, tipo: 'questoes', materia: topicoAlvo ? topicoPorId[topicoAlvo]?.materia : undefined, titulo: `Minissimulado – ${raio.nome}`, descricao: 'Questões da matéria do dia + leitura dos fundamentos das que errar.' }
      ];
      if (dow === 3 && disc) s.push(sessaoDiscursiva(data, 3));
      else {
        s.push(sessaoCurta(data, 3, pt.item, pt.passada, 'Português'));
        const g = proximoIII()!;
        s.push(sessaoCurta(data, 4, g.topico, g.passada, 'Gerais'));
      }
      plano.push({ ...base, tipo: 'reta_final', titulo: `Revisão final – ${raio.nome}`, sessoes: s });
      continue;
    }

    // ---------- Revisão semanal (domingo) ----------
    if (dow === 0) {
      plano.push({
        ...base, tipo: 'revisao', titulo: 'Revisão semanal',
        sessoes: [
          { id: `${data}-s1`, minutos: 40, tipo: 'flashcards', titulo: 'Flashcards + caderno de erros + Português', descricao: 'Cartões vencidos, questões erradas da semana e 10 questões de Português.' },
          { id: `${data}-s2`, minutos: 40, tipo: 'lei_seca', titulo: 'Releitura da lei seca da semana', descricao: topicosDaSemana.length ? `Releia: ${[...new Set(topicosDaSemana)].join(' · ')}.` : 'Releia os artigos estudados na semana.' },
          disc
            ? sessaoDiscursiva(data, 3)
            : { id: `${data}-s3`, minutos: 40, tipo: 'questoes', titulo: 'Minissimulado – Bloco II', descricao: 'Minissimulado de Conhecimentos Específicos na aba Simulados.' }
        ]
      });
      topicosDaSemana = [];
      continue;
    }

    // ---------- Simulado quinzenal (sábado das semanas ímpares) ----------
    if (dow === 6 && semana % 2 === 1) {
      plano.push({
        ...base, tipo: 'simulado', titulo: 'Simulado completo',
        sessoes: [{
          id: `${data}-s1`, minutos: 300, tipo: 'simulado', titulo: 'Simulado completo – 70 questões (5 h)',
          descricao: 'Condições de prova: 3h20 objetiva + 1h20 discursiva. Se não tiver 5 h hoje, faça a objetiva e deixe a discursiva para amanhã.'
        }]
      });
      continue;
    }

    // ---------- Dia de estudo (fases 1 e 2) ----------
    const nucleo = faseDia === 'nucleo';
    const a = nucleo ? (({ item, passada }) => ({ topico: item, passada }))(proximoNucleo()) : proximoII()!;
    const b = nucleo ? (({ item, passada }) => ({ topico: item, passada }))(proximoNucleo()) : proximoII()!;
    const sessoes: Sessao[] = [sessaoBlocoII(data, 1, a.topico, a.passada, nucleo), sessaoBlocoII(data, 2, b.topico, b.passada, nucleo)];
    if (dow === 3 && disc) sessoes.push(sessaoDiscursiva(data, 3));
    else {
      const pt = proximoPt();
      sessoes.push(sessaoCurta(data, 3, pt.item, pt.passada, 'Português'));
      const g = proximoIII()!;
      sessoes.push(sessaoCurta(data, 4, g.topico, g.passada, 'Gerais'));
    }
    for (const t of [a.topico, b.topico]) topicosDaSemana.push(resumoArtigos(t) || t.nome);
    plano.push({
      ...base, tipo: 'estudo',
      titulo: `${nucleo ? 'Núcleo do mandado' : nomeMat(a.topico.materia)}: ${a.topico.nome}`,
      sessoes
    });
  }
  return plano;
}

// ---------- Preservação do progresso ----------

export function diaComProgresso(d: DiaPlano): boolean {
  return d.feito || d.sessoes.some((s) => s.feita);
}

/**
 * Junta um cronograma novo com o antigo sem perder nada do que já foi feito:
 * - dias concluídos (ou com alguma sessão feita) ficam exatamente como estavam;
 * - anotações e links de vídeo do dia antigo passam para o dia novo da mesma data;
 * - dias antigos fora do novo período só ficam se tiverem progresso ou anotações.
 */
export function mesclarPlano(antigo: DiaPlano[], novo: DiaPlano[]): DiaPlano[] {
  const velho = new Map(antigo.map((d) => [d.data, d]));
  const datasNovas = new Set(novo.map((d) => d.data));
  const out: DiaPlano[] = [];
  for (const d of antigo) {
    if (!datasNovas.has(d.data) && (diaComProgresso(d) || d.anotacoes?.trim())) out.push(d);
  }
  for (const d of novo) {
    const v = velho.get(d.data);
    if (v && diaComProgresso(v)) out.push(v);
    else if (v?.anotacoes?.trim()) out.push({ ...d, anotacoes: v.anotacoes });
    else out.push(d);
  }
  return out.sort((x, y) => x.data.localeCompare(y.data));
}

/** Gera o cronograma das fases e mescla com o plano atual, preservando o progresso. */
export function replanejar(antigo: DiaPlano[], fases: FaseCronograma[], e: Edital = editalPadrao): DiaPlano[] {
  return mesclarPlano(antigo, gerarCronograma(e, { fases, jaVistos: topicosCobertos(antigo) }));
}

// ---------- Remanejamento ----------

export interface ResultadoAdiamento { plano: DiaPlano[]; descartado?: string }

/**
 * Adia um dia de estudo: o conteúdo dele e de todos os dias de estudo seguintes (não concluídos)
 * anda uma posição para frente. Revisões, simulados e a revisão final ficam onde estão.
 * O conteúdo do último dia de estudo é descartado.
 */
export function adiarDia(plano: DiaPlano[], data: string): ResultadoAdiamento {
  const novo = plano.map((d) => ({ ...d, sessoes: [...d.sessoes] }));
  const i = novo.findIndex((d) => d.data === data);
  if (i < 0 || novo[i].tipo !== 'estudo' || novo[i].feito) return { plano };
  const idx = novo.map((_, j) => j).filter((j) => j >= i && novo[j].tipo === 'estudo' && !novo[j].feito);
  const ultimo = novo[idx[idx.length - 1]];
  const descartado = idx.length > 1 ? ultimo.titulo : undefined;
  for (let k = idx.length - 1; k > 0; k--) {
    const destino = novo[idx[k]];
    const origem = novo[idx[k - 1]];
    destino.titulo = origem.titulo;
    destino.sessoes = origem.sessoes.map((s, n) => ({ ...s, id: `${destino.data}-s${n + 1}` }));
  }
  novo[i] = {
    ...novo[i], tipo: 'folga', titulo: 'Dia adiado (folga / reposição)',
    sessoes: [{ id: `${data}-s1`, minutos: 0, tipo: 'revisao', titulo: 'Sem conteúdo programado', descricao: 'O conteúdo deste dia foi empurrado para o próximo dia de estudo. Se sobrar tempo, revise flashcards.' }]
  };
  return { plano: novo, descartado };
}

/** IDs dos tópicos cobertos (sessões concluídas). */
export function topicosCobertos(plano: DiaPlano[]): Set<string> {
  const s = new Set<string>();
  for (const d of plano) for (const ses of d.sessoes) if ((d.feito || ses.feita) && ses.topico) s.add(ses.topico);
  return s;
}
