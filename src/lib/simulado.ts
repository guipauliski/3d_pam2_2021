// Montagem e correção de simulados conforme as regras do edital.
import { edital, grupoDaMateria } from './edital';
import type { GrupoSimuladoId, Letra, Questao, ResultadoGrupo } from './types';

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
  banco: Questao[], composicao: Partial<Record<GrupoSimuladoId, number>>, rnd: () => number = Math.random
): Montagem {
  const ids: string[] = [];
  const faltando: Partial<Record<GrupoSimuladoId, number>> = {};
  // Mantém a ordem da prova: PT, ESP, ATU, MAT, INF
  for (const g of edital.gruposSimulado) {
    const n = composicao[g.id] ?? 0;
    if (!n) continue;
    const disponiveis = embaralhar(banco.filter((q) => grupoDaQuestao(q) === g.id), rnd);
    const escolhidas = disponiveis.slice(0, n);
    ids.push(...escolhidas.map((q) => q.id));
    if (escolhidas.length < n) faltando[g.id] = n - escolhidas.length;
  }
  return { ids, faltando };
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
