// Montagem e correção de simulados conforme as regras do edital.
import { edital, grupoDaMateria } from './edital';
import { MATERIAS_RAIOX, dispositivoReferencia, faixaDaQuestao, materiaRaioX, numeroArtigo, ordemFaixa } from './incidencia';
import type { GrupoSimuladoId, Letra, Questao, ResultadoGrupo } from './types';

/** Ordem das matérias no Bloco II da prova; Legislação Especial (com NSCGJ) fecha o bloco. */
export const ORDEM_BLOCO_II = ['penal', 'processo_penal', 'processo_civil', 'constitucional', 'administrativo', 'civil', 'leg_especial'];

/** Distribuição padrão das 40 questões do Bloco II (projeção 2026, editável em Simulados). */
export const DISTRIBUICAO_PADRAO: Record<string, number> = Object.fromEntries(MATERIAS_RAIOX.map((m) => [m.id, m.projecao2026]));

/** Reparte n questões proporcionalmente à distribuição (maiores restos), para minissimulados menores. */
export function escalarDistribuicao(dist: Record<string, number>, n: number): Record<string, number> {
  const total = Object.values(dist).reduce((a, b) => a + b, 0);
  if (!total || total === n) return { ...dist };
  const brutos = Object.entries(dist).map(([m, v]) => ({ m, v: (v * n) / total }));
  const out = Object.fromEntries(brutos.map(({ m, v }) => [m, Math.floor(v)]));
  let falta = n - Object.values(out).reduce((a, b) => a + b, 0);
  for (const { m } of [...brutos].sort((a, b) => (b.v % 1) - (a.v % 1))) {
    if (falta <= 0) break;
    out[m]++;
    falta--;
  }
  return out;
}

/** Chave de ordenação de uma questão dentro da matéria: faixa (ordem da prova) e depois artigo crescente. */
export function chaveOrdem(q: Questao): [number, number] {
  const f = faixaDaQuestao(q);
  const ref = dispositivoReferencia(q)?.split(':')[1] ?? '';
  const n = numeroArtigo(ref);
  return [f ? ordemFaixa[f.id] : 9999, Number.isNaN(n) ? 99999 : n];
}

function compararOrdem(a: Questao, b: Questao) {
  const [fa, na] = chaveOrdem(a);
  const [fb, nb] = chaveOrdem(b);
  return fa - fb || na - nb || a.id.localeCompare(b.id);
}

/**
 * Escolhe n questões de uma matéria espalhando uma por faixa (rodadas: 1 de cada faixa, depois a 2ª de cada…)
 * e devolve em ordem crescente de artigo.
 */
export function escolherPorFaixa(qs: Questao[], n: number, rnd: () => number = Math.random): Questao[] {
  const porFaixa = new Map<string, Questao[]>();
  for (const q of embaralhar(qs, rnd)) {
    const k = faixaDaQuestao(q)?.id ?? 'sem-faixa';
    if (!porFaixa.has(k)) porFaixa.set(k, []);
    porFaixa.get(k)!.push(q);
  }
  const grupos = [...porFaixa.entries()].sort(([a], [b]) => (ordemFaixa[a] ?? 9999) - (ordemFaixa[b] ?? 9999)).map(([, g]) => g);
  const escolhidas: Questao[] = [];
  while (escolhidas.length < n && grupos.some((g) => g.length)) {
    for (const g of grupos) {
      if (escolhidas.length >= n) break;
      const q = g.shift();
      if (q) escolhidas.push(q);
    }
  }
  return escolhidas.sort(compararOrdem);
}

/**
 * Monta o Bloco II: n questões por matéria (Penal 6, PP 6, PC 6, Constitucional 5, Administrativo 5, Civil 6, Leg. Especial 6),
 * uma por faixa, em ordem crescente de artigo. Leg. Especial fecha o bloco: LEF → CNJ 354 → taxa judiciária → NSCGJ.
 * Se faltar questão numa matéria, completa com as sobras das outras.
 */
export function montarBlocoII(
  banco: Questao[], n: number, distribuicao: Record<string, number> = DISTRIBUICAO_PADRAO, rnd: () => number = Math.random
): { questoes: Questao[]; faltando: number } {
  const dist = escalarDistribuicao(distribuicao, n);
  const doBloco = banco.filter((q) => grupoDaQuestao(q) === 'ESP');
  const porMateria = new Map<string, Questao[]>();
  for (const q of doBloco) {
    const m = materiaRaioX[q.materia] ?? q.materia;
    if (!porMateria.has(m)) porMateria.set(m, []);
    porMateria.get(m)!.push(q);
  }
  const escolhidas = new Set<string>();
  const resultado: Questao[] = [];
  for (const m of ORDEM_BLOCO_II) {
    const sel = escolherPorFaixa(porMateria.get(m) ?? [], dist[m] ?? 0, rnd);
    sel.forEach((q) => escolhidas.add(q.id));
    resultado.push(...sel);
  }
  // Completa com sobras (mantendo a ordem do bloco depois).
  const sobras = embaralhar(doBloco.filter((q) => !escolhidas.has(q.id)), rnd);
  while (resultado.length < n && sobras.length) resultado.push(sobras.shift()!);
  const pos = (q: Questao) => ORDEM_BLOCO_II.indexOf(materiaRaioX[q.materia] ?? q.materia);
  resultado.sort((a, b) => pos(a) - pos(b) || compararOrdem(a, b));
  return { questoes: resultado, faltando: Math.max(0, n - resultado.length) };
}

/** Composição oficial da prova objetiva: 15 PT / 40 específicos / 3 atualidades+EPD / 7 mat+RL / 5 informática. */
export const COMPOSICAO_OFICIAL: Record<GrupoSimuladoId, number> = Object.fromEntries(
  edital.gruposSimulado.map((g) => [g.id, g.questoes])
) as Record<GrupoSimuladoId, number>;

export function grupoDaQuestao(q: Questao): GrupoSimuladoId | undefined {
  return grupoDaMateria(q.materia)?.id;
}

/** Embaralha com gerador opcional (útil para testes determinísticos). */
export function embaralhar<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface Montagem { ids: string[]; faltando: Partial<Record<GrupoSimuladoId, number>> }

export function montarSimulado(
  banco: Questao[], composicao: Partial<Record<GrupoSimuladoId, number>>, rnd: () => number = Math.random,
  distribuicaoBlocoII: Record<string, number> = DISTRIBUICAO_PADRAO
): Montagem {
  const ids: string[] = [];
  const faltando: Partial<Record<GrupoSimuladoId, number>> = {};
  // Mantém a ordem da prova: PT, ESP, ATU, MAT, INF
  for (const g of edital.gruposSimulado) {
    const n = composicao[g.id] ?? 0;
    if (!n) continue;
    if (g.id === 'ESP') {
      const b = montarBlocoII(banco, n, distribuicaoBlocoII, rnd);
      ids.push(...b.questoes.map((q) => q.id));
      if (b.faltando) faltando.ESP = b.faltando;
      continue;
    }
    const disponiveis = embaralhar(banco.filter((q) => grupoDaQuestao(q) === g.id), rnd);
    const escolhidas = disponiveis.slice(0, n);
    ids.push(...escolhidas.map((q) => q.id));
    if (escolhidas.length < n) faltando[g.id] = n - escolhidas.length;
  }
  return { ids, faltando };
}

/** Critérios de desempate exibidos no resultado: acertos no Bloco II e em Língua Portuguesa. */
export function desempate(porGrupo: ResultadoGrupo[]) {
  const g = (id: GrupoSimuladoId) => porGrupo.find((x) => x.grupo === id);
  return { blocoII: g('ESP'), portugues: g('PT') };
}

/** Mínimo de acertos para não ser eliminado: 50% do bloco, arredondando para cima (15 → 8, 40 → 20). */
export function minimoAcertos(total: number): number {
  return Math.ceil(total * 0.5);
}

export interface Correcao {
  porGrupo: ResultadoGrupo[]; total: number; acertos: number; nota: number;
  habilitado: boolean; motivos: string[];
}

/**
 * Corrige um simulado.
 * - Nota: escala 0 a 10, todas as questões com o mesmo peso.
 * - Eliminado se: nota < 5, ou < 50% em Língua Portuguesa (bloco I), ou < 50% em Conhecimentos Específicos (bloco II).
 *   Blocos ausentes do simulado (minissimulados) não contam para a regra dos 50%.
 */
export function corrigirSimulado(questoes: Questao[], respostas: Record<string, Letra | undefined>): Correcao {
  const mapa = new Map<GrupoSimuladoId, ResultadoGrupo>();
  for (const g of edital.gruposSimulado) mapa.set(g.id, { grupo: g.id, total: 0, acertos: 0 });
  let acertos = 0;
  for (const q of questoes) {
    const g = grupoDaQuestao(q);
    const certo = respostas[q.id] === q.gabarito;
    if (certo) acertos++;
    if (g) {
      const r = mapa.get(g)!;
      r.total++;
      if (certo) r.acertos++;
    }
  }
  const total = questoes.length;
  const nota = total ? Math.round((acertos / total) * 1000) / 100 : 0;
  const motivos: string[] = [];
  if (nota < 5) motivos.push(`Nota ${nota.toFixed(2)} abaixo de 5,00`);
  for (const [id, nome] of [['PT', 'Língua Portuguesa'], ['ESP', 'Conhecimentos Específicos']] as const) {
    const r = mapa.get(id)!;
    if (r.total > 0 && r.acertos < minimoAcertos(r.total)) {
      motivos.push(`${nome}: ${r.acertos}/${r.total} acertos (mínimo ${minimoAcertos(r.total)})`);
    }
  }
  return {
    porGrupo: [...mapa.values()].filter((r) => r.total > 0),
    total, acertos, nota, habilitado: motivos.length === 0, motivos
  };
}

/** Nota da discursiva estimada a partir do checklist (cada critério 0 a 5) → escala 0 a 40. */
export function notaDiscursiva(checklist: Record<string, number>, criterios: string[]): number {
  if (criterios.length === 0) return 0;
  const soma = criterios.reduce((s, c) => s + Math.max(0, Math.min(5, checklist[c] ?? 0)), 0);
  return Math.round((soma / (criterios.length * 5)) * 400) / 10;
}
