// Cálculos de progresso usados no painel e nas listas.
import { topicosCobertos } from './cronograma';
import { edital, materiaPorId, todosDispositivos } from './edital';
import type { DiaPlano, EstadoArtigo, ResultadoSimulado } from './types';

export interface ProgressoMateria { materia: string; topicos: number; cobertos: number; artigos: number; lidos: number }

export function progressoPorMateria(plano: DiaPlano[], artigos: Record<string, EstadoArtigo>): ProgressoMateria[] {
  const cobertos = topicosCobertos(plano);
  return edital.materias.map((m) => {
    const ts = edital.topicos.filter((t) => t.materia === m.id);
    const ds = todosDispositivos.filter((d) => ts.some((t) => t.id === d.topico));
    return {
      materia: m.id,
      topicos: ts.length,
      cobertos: ts.filter((t) => cobertos.has(t.id)).length,
      artigos: ds.length,
      lidos: ds.filter((d) => (artigos[d.id]?.status ?? 'nao_lido') !== 'nao_lido').length
    };
  });
}

export function somar(ps: ProgressoMateria[]) {
  return ps.reduce((a, p) => ({ topicos: a.topicos + p.topicos, cobertos: a.cobertos + p.cobertos, artigos: a.artigos + p.artigos, lidos: a.lidos + p.lidos }),
    { topicos: 0, cobertos: 0, artigos: 0, lidos: 0 });
}

export function progressoPorBloco(ps: ProgressoMateria[]) {
  return edital.blocos.map((b) => ({ bloco: b, ...somar(ps.filter((p) => materiaPorId[p.materia].bloco === b.id)) }));
}

/** Alerta: blocos eliminatórios abaixo de 50% no último simulado que os incluiu. */
export function alertasEliminatorios(simulados: ResultadoSimulado[]): string[] {
  const alertas: string[] = [];
  for (const [g, nome] of [['PT', 'Língua Portuguesa (Bloco I)'], ['ESP', 'Conhecimentos Específicos (Bloco II)']] as const) {
    const ultimo = [...simulados].reverse().find((s) => s.porGrupo.some((r) => r.grupo === g && r.total > 0));
    const r = ultimo?.porGrupo.find((x) => x.grupo === g);
    if (r && r.acertos < Math.ceil(r.total * 0.5)) {
      alertas.push(`${nome}: ${r.acertos}/${r.total} no último simulado (${ultimo!.nome}) – abaixo dos 50% eliminatórios.`);
    }
  }
  return alertas;
}
