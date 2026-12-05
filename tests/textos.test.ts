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
