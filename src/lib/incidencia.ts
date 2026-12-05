// Incidência das provas de 2023 e 2024 por faixa do Anexo VIII (fonte: Raio-X do Edital, Aprovação Tribunais, 24/11/2026).
import { edital, expandirFaixas, idDispositivo, topicoPorId } from './edital';
import type { AnoProva, FaixaIncidencia, IncidenciaMateria, Questao } from './types';

export const FAIXAS: FaixaIncidencia[] = edital.faixasBlocoII;
export const MATERIAS_RAIOX: IncidenciaMateria[] = edital.incidenciaMaterias;

/** Matéria do edital → matéria do Raio-X (NSCGJ conta dentro de Legislação Especial). */
export const materiaRaioX: Record<string, string> = Object.fromEntries(
  MATERIAS_RAIOX.flatMap((m) => m.materias.map((x) => [x, m.id]))
);

export function totalFaixa(f: FaixaIncidencia): number {
  return f.incidencia['2023'] + f.incidencia['2024'];
}

/** Nível do mapa de calor: 0 = não caiu, 1 = 1–2 questões, 2 = 3–4, 3 = 5 ou mais. */
export function nivelCalor(total: number): 0 | 1 | 2 | 3 {
  if (total <= 0) return 0;
  if (total <= 2) return 1;
  if (total <= 4) return 2;
  return 3;
}

export const ROTULO_CALOR = ['não caiu', '1–2 questões', '3–4 questões', '5+ questões'] as const;

// ---------- Dispositivos cobrados ----------

/** id do dispositivo ("cp:121") → anos em que caiu ([] = caiu, mas o Raio-X não separa o ano). */
export const anosPorDispositivo: Map<string, AnoProva[]> = (() => {
  const m = new Map<string, AnoProva[]>();
  for (const f of FAIXAS) {
    for (const d of f.incidencia.dispositivosCobrados) {
      const id = idDispositivo(...(d.id.split(':') as [string, string]));
      const anos = new Set([...(m.get(id) ?? []), ...d.anos]);
      m.set(id, [...anos].sort() as AnoProva[]);
    }
  }
  return m;
})();

export function jaCaiu(idDisp: string): boolean {
  return anosPorDispositivo.has(idDisp);
}

export function rotuloCaiu(anos: AnoProva[] | undefined): string | undefined {
  if (!anos) return undefined;
  if (anos.length === 2) return 'Caiu nos dois';
  if (anos.length === 1) return `Caiu em ${anos[0]}`;
  return 'Caiu em 2023/2024';
}

// ---------- Faixa de um artigo ou de uma questão ----------

/** "311-A" → 311.01 (para ordenar); "Lei inteira" → NaN. */
export function numeroArtigo(ref: string): number {
  const m = ref.match(/^(\d+)(?:-([A-Z]))?/);
  if (!m) return Number.NaN;
  return Number(m[1]) + (m[2] ? (m[2].charCodeAt(0) - 64) / 100 : 0);
}

interface Intervalo { faixa: FaixaIncidencia; lei: string; de: number; ate: number; ordem: number }

const INTERVALOS: Intervalo[] = FAIXAS.flatMap((faixa, ordem) =>
  faixa.intervalos.map((txt) => {
    const [lei, r] = txt.split(':');
    if (r === '*') return { faixa, lei, de: -Infinity, ate: Infinity, ordem };
    const [de, ate = de] = r.split('-').map(Number);
    return { faixa, lei, de, ate: ate + 0.99, ordem };
  })
);

/** Faixa do Raio-X que contém o dispositivo. Se houver sobreposição, vale o intervalo mais estreito. */
export function faixaDoDispositivo(idDisp: string): FaixaIncidencia | undefined {
  const [lei, ref = ''] = idDisp.split(':');
  const n = numeroArtigo(ref);
  let melhor: Intervalo | undefined;
  for (const it of INTERVALOS) {
    if (it.lei !== lei) continue;
    const dentro = it.de === -Infinity || (!Number.isNaN(n) && n >= it.de && n <= it.ate);
    if (dentro && (!melhor || it.ate - it.de < melhor.ate - melhor.de)) melhor = it;
  }
  return melhor?.faixa;
}

/** Primeiro dispositivo de referência da questão (o declarado, ou o 1º artigo do tópico). */
export function dispositivoReferencia(q: Pick<Questao, 'dispositivos' | 'topico'>): string | undefined {
  if (q.dispositivos?.length) return q.dispositivos[0];
  const t = q.topico ? topicoPorId[q.topico] : undefined;
  if (t?.lei && t.arts?.length) return idDispositivo(t.lei, expandirFaixas(t.arts)[0]);
  return undefined;
}

export function faixaDaQuestao(q: Pick<Questao, 'dispositivos' | 'topico'>): FaixaIncidencia | undefined {
  for (const d of q.dispositivos ?? []) {
    const f = faixaDoDispositivo(d);
    if (f) return f;
  }
  const ref = dispositivoReferencia(q);
  if (ref) {
    const f = faixaDoDispositivo(ref);
    if (f) return f;
  }
  return q.topico ? FAIXAS.find((f) => f.topicos.includes(q.topico!)) : undefined;
}

/** Posição da faixa dentro da matéria (a ordem dos dados já é a da prova). */
export const ordemFaixa: Record<string, number> = Object.fromEntries(FAIXAS.map((f, i) => [f.id, i]));

// ---------- Resumos ----------

export function faixasDaMateria(idRaioX: string): FaixaIncidencia[] {
  return FAIXAS.filter((f) => f.materia === idRaioX);
}

export function faixasDoTopico(topico: string): FaixaIncidencia[] {
  return FAIXAS.filter((f) => f.topicos.includes(topico));
}

/** As faixas que mais caíram somando 2023 e 2024. */
export function campeoes(n = 3): FaixaIncidencia[] {
  return [...FAIXAS].sort((a, b) => totalFaixa(b) - totalFaixa(a) || ordemFaixa[a.id] - ordemFaixa[b.id]).slice(0, n);
}

/** Nome curto para exibir (o que está antes do parêntese). */
export function nomeCurto(f: FaixaIncidencia): string {
  return f.nome.replace(/\s*\(.*\)\s*$/, '');
}

/** Peso de estudo de um tópico: soma da incidência das faixas que ele cobre (mínimo 1). */
export function pesoIncidenciaTopico(topico: string): number {
  return Math.max(1, faixasDoTopico(topico).reduce((s, f) => s + totalFaixa(f), 0));
}
