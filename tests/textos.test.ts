import { describe, expect, it } from 'vitest';
import textos from '../src/data/textos-lei.json';
import { todosDispositivos } from '../src/lib/edital';
import { separarRotulo, textoCorrido, type TextosLei } from '../src/lib/textosLei';

const T = textos as unknown as TextosLei;

describe('texto dos artigos', () => {
  it('todo artigo do edital tem texto', () => {
    expect(todosDispositivos.filter((d) => !T[d.id]?.p.length).map((d) => d.id)).toEqual([]);
  });
  it('o texto é do artigo certo', () => {
    expect(T['cpc:252'].p[0][1]).toMatch(/^Art\. 252/);
    expect(T['cpp:28-A'].p[0][1]).toMatch(/^Art\. 28-A/);
    expect(T['nscgj:1091-A'].p[0][1]).toMatch(/^Art\. 1\.091-A/);
    expect(T['cf:5'].p.some(([c, t]) => c === 'inc' && t.startsWith('XI'))).toBe(true);
  });
  it('negrito só no rótulo do parágrafo', () => {
    expect(separarRotulo('Art. 252. Quando, por 2 vezes')).toEqual(['Art. 252. ', 'Quando, por 2 vezes']);
    expect(separarRotulo('§ 1º Nos condomínios')[0]).toBe('§ 1º ');
    expect(separarRotulo('Parágrafo único - A lei')[0]).toBe('Parágrafo único - ');
    expect(separarRotulo('II - renunciar')[0]).toBe('II - ');
    expect(separarRotulo('Ninguém pode')[0]).toBe('');
  });
  it('texto corrido para flashcard', () => {
    expect(textoCorrido(T['cp:2'])).toMatch(/^Art\. 2º[\s\S]*Parágrafo único/);
  });
});

describe('checklist VUNESP com texto de lei', () => {
  it('todo artigo citado no checklist existe nos textos embutidos', async () => {
    const { CHECKLIST_VUNESP, artigosDaFaixa } = await import('../src/lib/checklist');
    const textos = (await import('../src/data/textos-lei.json')).default as Record<string, unknown>;
    const faltando: string[] = [];
    for (const g of CHECKLIST_VUNESP) for (const i of g.itens) {
      const ids = i.faixa ? [...artigosDaFaixa(i.faixa).cairam, ...artigosDaFaixa(i.faixa).outros] : i.arts ?? [];
      for (const id of ids) if (!textos[id]) faltando.push(`${i.id} → ${id}`);
    }
    expect(faltando).toEqual([]);
  });
  it('todo item tem texto embutido (nenhum depende do Planalto)', async () => {
    const { CHECKLIST_VUNESP, artigosDaFaixa } = await import('../src/lib/checklist');
    const sem = CHECKLIST_VUNESP.flatMap((g) => g.itens).filter((i) => {
      if (i.faixa) { const a = artigosDaFaixa(i.faixa); return a.cairam.length + a.outros.length === 0; }
      return !i.arts?.length;
    }).map((i) => i.id);
    expect(sem).toEqual([]);
  });
});
