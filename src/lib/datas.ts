// Datas são sempre strings "AAAA-MM-DD". As contas são feitas em UTC para não sofrer com fuso/horário de verão.

export function paraData(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

export function paraIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function somarDias(iso: string, n: number): string {
  const d = paraData(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return paraIso(d);
}

export function diferencaDias(de: string, ate: string): number {
  return Math.round((paraData(ate).getTime() - paraData(de).getTime()) / 86400000);
}

/** 0 = domingo ... 6 = sábado */
export function diaDaSemana(iso: string): number {
  return paraData(iso).getUTCDay();
}

/** Data de hoje no fuso do aparelho. */
export function hoje(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dia}`;
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function formatarData(iso: string, comSemana = true): string {
  const d = paraData(iso);
  const txt = `${d.getUTCDate()} ${MESES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  return comSemana ? `${DIAS[d.getUTCDay()]}, ${txt}` : txt;
}

export function formatarCurta(iso: string): string {
  const d = paraData(iso);
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function nomeDiaSemana(iso: string): string {
  return DIAS[diaDaSemana(iso)];
}

/**
 * Sequência de dias estudados terminando hoje (ou ontem, se hoje ainda não estudou).
 */
export function calcularSequencia(diasEstudados: Iterable<string>, referencia: string): number {
  const set = new Set(diasEstudados);
  let dia = set.has(referencia) ? referencia : somarDias(referencia, -1);
  let n = 0;
  while (set.has(dia)) {
    n++;
    dia = somarDias(dia, -1);
  }
  return n;
}

export function formatarDuracao(seg: number): string {
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = Math.floor(seg % 60);
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

/** Segunda-feira da semana (seg–dom) que contém a data. */
export function inicioSemana(iso: string): string {
  const dow = diaDaSemana(iso);
  return somarDias(iso, dow === 0 ? -6 : 1 - dow);
}
