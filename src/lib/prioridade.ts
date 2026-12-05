// Conteúdo obrigatório: classifica os artigos do Bloco II pela chance de cair na prova de 2026.
//
// Modelo (transparente, sem "chute"):
// 1. Cada matéria tem a projeção de questões para 2026 (Raio-X do Edital).
// 2. A fatia de cada faixa é a sua participação nas questões de 2023+2024 da matéria, com suavização
//    (+0,5 questão por faixa, para que uma faixa que nunca caiu não fique com chance zero).
// 3. Chance de a faixa ter ao menos 1 questão em 2026 = 1 − (1 − fatia)^(questões projetadas da matéria).
// 4. O artigo herda o nível da faixa e sobe ou desce conforme o histórico dele:
//    caiu em 2023 e 2024 → Obrigatório; caiu em um ano → sobe um nível; está no checklist VUNESP → mantém;
//    nunca caiu → desce um nível.
import { CHECKLIST_VUNESP } from './checklist';
import { todosDispositivos } from './edital';
import { FAIXAS, MATERIAS_RAIOX, anosPorDispositivo, faixaDoDispositivo, numeroArtigo, ordemFaixa, totalFaixa } from './incidencia';
import type { AnoProva, Dispositivo, FaixaIncidencia } from './types';

export type Nivel = 0 | 1 | 2 | 3;

export const NIVEIS: { id: Nivel; rotulo: string; desc: string; cls: string }[] = [
  { id: 3, rotulo: 'Obrigatório', desc: 'Não pode ir para a prova sem dominar', cls: 'bg-red-600 text-white' },
  { id: 2, rotulo: 'Alta chance', desc: 'Grande probabilidade de cair', cls: 'bg-orange-500 text-white' },
  { id: 1, rotulo: 'Média chance', desc: 'Pode cair; leia depois dos anteriores', cls: 'bg-amber-200 text-amber-950 dark:bg-amber-800 dark:text-amber-50' },
  { id: 0, rotulo: 'Baixa chance', desc: 'Raramente cobrado; só se sobrar tempo', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-100' }
];
export const nivelInfo = (n: Nivel) => NIVEIS.find((x) => x.id === n)!;

const SUAVIZACAO = 0.5;

/** Chance (0–1) de a faixa ter ao menos uma questão em 2026. */
export const chancePorFaixa: Map<string, number> = (() => {
  const m = new Map<string, number>();
  for (const mat of MATERIAS_RAIOX) {
    const fs = FAIXAS.filter((f) => f.materia === mat.id);
    const soma = fs.reduce((s, f) => s + totalFaixa(f) + SUAVIZACAO, 0);
    for (const f of fs) {
      const fatia = (totalFaixa(f) + SUAVIZACAO) / soma;
      m.set(f.id, 1 - (1 - fatia) ** mat.projecao2026);
    }
  }
  return m;
})();

export function nivelDaChance(p: number): Nivel {
  if (p >= 0.7) return 3;
  if (p >= 0.55) return 2;
  if (p >= 0.35) return 1;
  return 0;
}

export const nivelFaixa = (f: FaixaIncidencia): Nivel => nivelDaChance(chancePorFaixa.get(f.id) ?? 0);

/** Artigos citados nos itens do checklist VUNESP (temas que a banca mais explora). */
export const artigosChecklist: Set<string> = new Set(CHECKLIST_VUNESP.flatMap((g) => g.itens.flatMap((i) => i.arts ?? [])));

export interface ConteudoPrioritario {
  d: Dispositivo; faixa: FaixaIncidencia; chance: number; nivel: Nivel; anos?: AnoProva[]; checklist: boolean; motivo: string;
}

const clamp = (n: number) => Math.max(0, Math.min(3, n)) as Nivel;

export function classificar(d: Dispositivo, faixa: FaixaIncidencia): ConteudoPrioritario {
  const chance = chancePorFaixa.get(faixa.id) ?? 0;
  const base = nivelDaChance(chance);
  const anos = anosPorDispositivo.get(d.id);
  const checklist = artigosChecklist.has(d.id);
  const pctTxt = `faixa com ${Math.round(chance * 100)}% de chance`;
  if (anos && anos.length === 2) return { d, faixa, chance, nivel: 3, anos, checklist, motivo: `caiu em 2023 e 2024 · ${pctTxt}` };
  if (anos) return { d, faixa, chance, nivel: clamp(base + 1), anos, checklist, motivo: `${anos.length ? `caiu em ${anos[0]}` : 'já caiu'} · ${pctTxt}` };
  if (checklist) return { d, faixa, chance, nivel: base, checklist, motivo: `tema do checklist VUNESP · ${pctTxt}` };
  return { d, faixa, chance, nivel: clamp(base - 1), checklist, motivo: `nunca caiu · ${pctTxt}` };
}

/** Todos os artigos do Bloco II classificados, do mais provável ao menos provável. */
export const CONTEUDO: ConteudoPrioritario[] = (() => {
  const vistos = new Set<string>();
  const out: ConteudoPrioritario[] = [];
  for (const d of todosDispositivos) {
    if (vistos.has(d.id)) continue;
    const f = faixaDoDispositivo(d.id);
    if (!f) continue;
    vistos.add(d.id);
    out.push(classificar(d, f));
  }
  return out.sort((a, b) => b.nivel - a.nivel || b.chance - a.chance || ordemFaixa[a.faixa.id] - ordemFaixa[b.faixa.id]
    || (numeroArtigo(a.d.ref) || 0) - (numeroArtigo(b.d.ref) || 0) || a.d.ref.localeCompare(b.d.ref));
})();

export const nivelPorArtigo: Map<string, Nivel> = new Map(CONTEUDO.map((c) => [c.d.id, c.nivel]));
