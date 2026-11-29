// Acesso tipado aos dados do edital e expansão das faixas de artigos ("1-12", "311-A", "196, inciso XX").
import bruto from '../data/edital.json';
import type { Dispositivo, Edital, Lei, Materia, Topico } from './types';

export const edital = bruto as unknown as Edital;

/** Formata o número do artigo: 1 → "1º", 1091 → "1.091", "1091-A" → "1.091-A". */
export function formatarNumeroArtigo(ref: string): string {
  const m = ref.match(/^(\d+)(.*)$/);
  if (!m) return ref;
  const n = Number(m[1]);
  const base = n < 10 ? `${n}º` : n >= 1000 ? `${Math.floor(n / 1000)}.${String(n % 1000).padStart(3, '0')}` : String(n);
  return base + m[2];
}

export function rotuloArtigo(ref: string): string {
  if (!/^\d/.test(ref)) return ref; // ex.: "Lei inteira"
  return `Art. ${formatarNumeroArtigo(ref)}`;
}

/** Expande uma lista de faixas em referências individuais. "320-327" vira 320, 321, ..., 327. */
export function expandirFaixas(faixas: string[]): string[] {
  const out: string[] = [];
  for (const f of faixas) {
    const m = f.match(/^(\d+)-(\d+)$/); // faixa numérica; "311-A" não casa porque "A" não é número
    if (m) {
      const ini = Number(m[1]);
      const fim = Number(m[2]);
      if (fim < ini) throw new Error(`Faixa inválida: ${f}`);
      for (let i = ini; i <= fim; i++) out.push(String(i));
    } else {
      out.push(f.trim());
    }
  }
  return out;
}

export function idDispositivo(lei: string, ref: string): string {
  return `${lei}:${ref.replace(/[^\w-]+/g, '_')}`;
}

export function dispositivosDoTopico(t: Topico): Dispositivo[] {
  if (!t.lei || !t.arts) return [];
  return expandirFaixas(t.arts).map((ref) => ({
    id: idDispositivo(t.lei!, ref), lei: t.lei!, topico: t.id, ref, rotulo: rotuloArtigo(ref)
  }));
}

/** Todos os dispositivos do edital, na ordem em que aparecem. */
export const todosDispositivos: Dispositivo[] = edital.topicos.flatMap(dispositivosDoTopico);

export const materiaPorId: Record<string, Materia> = Object.fromEntries(edital.materias.map((m) => [m.id, m]));
export const leiPorId: Record<string, Lei> = Object.fromEntries(edital.leis.map((l) => [l.id, l]));
export const topicoPorId: Record<string, Topico> = Object.fromEntries(edital.topicos.map((t) => [t.id, t]));

export function nomeMateria(id?: string): string {
  return (id && materiaPorId[id]?.nome) || id || '';
}

export function topicosDaMateria(materia: string): Topico[] {
  return edital.topicos.filter((t) => t.materia === materia);
}

export function materiasDoBloco(bloco: string): Materia[] {
  return edital.materias.filter((m) => m.bloco === bloco);
}

export function grupoDaMateria(materia: string) {
  return edital.gruposSimulado.find((g) => g.materias.includes(materia));
}

/** Texto curto com os artigos de um tópico, ex.: "CPC, arts. 249 a 259". */
export function resumoArtigos(t: Topico): string {
  if (!t.lei || !t.arts) return '';
  const lei = leiPorId[t.lei];
  const partes = t.arts.map((f) => {
    const m = f.match(/^(\d+)-(\d+)$/);
    return m ? `${formatarNumeroArtigo(m[1])} a ${formatarNumeroArtigo(m[2])}` : formatarNumeroArtigo(f);
  });
  if (partes.length === 1 && !/^\d/.test(t.arts[0])) return `${lei.sigla} – ${t.arts[0].toLowerCase()}`;
  return `${lei.sigla}, arts. ${partes.join('; ')}`;
}
