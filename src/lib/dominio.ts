// Trilha de domínio: mede quanto cada tópico do edital está dominado e sugere o próximo passo.
// Inspirada no "Mastery Path" do DeepTutor, mas calculada só com os dados do aparelho (sem IA).
import { topicosCobertos } from './cronograma';
import { dispositivosDoTopico, edital, materiaPorId } from './edital';
import type { DiaPlano, Dispositivo, EstadoArtigo, Questao, StatusArtigo, Tentativa, Topico } from './types';

export type Nivel = 'iniciar' | 'em_progresso' | 'consolidando' | 'dominado';
export type Acao = 'teoria' | 'lei_seca' | 'questoes' | 'revisar_erros' | 'manter';

export interface DominioTopico {
  topico: Topico;
  pontuacao: number; // 0–100
  nivel: Nivel;
  coberto: boolean; // sessão concluída no cronograma
  artigos: number;
  leitura: number; // 0–100, ponderada pelo status de cada artigo
  questoesNoBanco: number;
  respondidas: number;
  acerto: number; // 0–100, pela última tentativa de cada questão
  acao: Acao;
  prioridade: number; // quanto maior, mais urgente
}

const PESO_STATUS: Record<StatusArtigo, number> = { nao_lido: 0, lido: 0.4, revisado: 0.7, dominado: 1 };

/** Questões respondidas abaixo deste número não dão confiança suficiente no acerto. */
export const MINIMO_QUESTOES = 5;

export function nivelDe(p: number): Nivel {
  if (p >= 75) return 'dominado';
  if (p >= 50) return 'consolidando';
  if (p >= 25) return 'em_progresso';
  return 'iniciar';
}

export const ROTULO_NIVEL: Record<Nivel, string> = {
  iniciar: 'Começar', em_progresso: 'Em progresso', consolidando: 'Consolidando', dominado: 'Dominado'
};

export const ROTULO_ACAO: Record<Acao, string> = {
  teoria: 'Estudar a teoria',
  lei_seca: 'Ler a lei seca',
  questoes: 'Resolver questões',
  revisar_erros: 'Revisar os erros',
  manter: 'Manter com flashcards'
};

export interface EntradaDominio {
  plano: DiaPlano[];
  artigos: Record<string, EstadoArtigo>;
  extras: Dispositivo[];
  tentativas: Record<string, Tentativa[]>;
  banco: Questao[];
}

export function calcularDominio(t: Topico, e: EntradaDominio, cobertos = topicosCobertos(e.plano)): DominioTopico {
  const ds = [...dispositivosDoTopico(t), ...e.extras.filter((x) => x.topico === t.id)];
  const leitura = ds.length
    ? (ds.reduce((a, d) => a + PESO_STATUS[e.artigos[d.id]?.status ?? 'nao_lido'], 0) / ds.length) * 100
    : 0;

  const qs = e.banco.filter((q) => q.topico === t.id);
  const ultimas = qs.map((q) => e.tentativas[q.id]?.at(-1)).filter((x): x is Tentativa => Boolean(x));
  const respondidas = ultimas.length;
  const acerto = respondidas ? (ultimas.filter((x) => x.correta).length / respondidas) * 100 : 0;
  // Poucas questões respondidas: o acerto conta só em parte (evita "dominado" com 1 acerto).
  const confianca = Math.min(1, respondidas / MINIMO_QUESTOES);
  const desempenho = acerto * confianca;

  const coberto = cobertos.has(t.id);
  const pontuacao = Math.round(
    ds.length
      ? 0.2 * (coberto ? 100 : 0) + 0.35 * leitura + 0.45 * desempenho
      : 0.3 * (coberto ? 100 : 0) + 0.7 * desempenho
  );

  let acao: Acao;
  if (!coberto && pontuacao < 25) acao = 'teoria';
  else if (ds.length && leitura < 50) acao = 'lei_seca';
  else if (respondidas < MINIMO_QUESTOES) acao = 'questoes';
  else if (acerto < 70) acao = 'revisar_erros';
  else acao = 'manter';

  const m = materiaPorId[t.materia];
  const bloco = edital.blocos.find((b) => b.id === m?.bloco);
  const prioridade = (100 - pontuacao) * (m?.pesoEstudo ?? 1) * (t.prioridade ? 1.5 : 1) * (bloco?.eliminatorio ? 1.2 : 1);

  return {
    topico: t, pontuacao, nivel: nivelDe(pontuacao), coberto, artigos: ds.length, leitura: Math.round(leitura),
    questoesNoBanco: qs.length, respondidas, acerto: Math.round(acerto), acao, prioridade
  };
}

export function trilhaCompleta(e: EntradaDominio): DominioTopico[] {
  const cobertos = topicosCobertos(e.plano);
  return edital.topicos.map((t) => calcularDominio(t, e, cobertos));
}

/** Os próximos passos: tópicos ainda não dominados, do mais urgente ao menos urgente. */
export function proximosPassos(trilha: DominioTopico[], n = 5): DominioTopico[] {
  return trilha.filter((d) => d.nivel !== 'dominado').sort((a, b) => b.prioridade - a.prioridade).slice(0, n);
}

/** Link da tela certa para executar a ação sugerida. */
export function linkDaAcao(d: DominioTopico, plano: DiaPlano[] = []): string {
  switch (d.acao) {
    case 'teoria': {
      // O dia do cronograma em que a teoria deste tópico está marcada (o primeiro ainda não feito).
      const dia = plano.find((x) => !x.feito && x.sessoes.some((s) => s.topico === d.topico.id && !s.feita));
      return dia ? `/cronograma/${dia.data}` : '/cronograma';
    }
    case 'lei_seca': return d.topico.lei ? `/lei-seca/${d.topico.lei}?topico=${d.topico.id}` : '/lei-seca';
    case 'questoes': return `/questoes?topico=${d.topico.id}`;
    case 'revisar_erros': return '/revisao';
    case 'manter': return '/revisao';
    default: return '/cronograma';
  }
}
