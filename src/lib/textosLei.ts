// Texto dos artigos (vem do app "Lei Seca"; gerado por scripts/gerar-textos-lei.py).
// Carregado sob demanda (arquivo à parte) para o app abrir rápido.
import { useEffect, useState } from 'react';

/** Parágrafo: [classe, texto]. Classes: "" caput · par · inc · ali · pena · note · rub */
export type Paragrafo = [string, string];
export interface TextoArtigo { p: Paragrafo[]; rub?: string; ex?: string[] }
export type TextosLei = Record<string, TextoArtigo>;

let cache: TextosLei | undefined;
let promessa: Promise<TextosLei> | undefined;

export function carregarTextos(): Promise<TextosLei> {
  if (cache) return Promise.resolve(cache);
  promessa ??= import('../data/textos-lei.json').then((m) => (cache = m.default as unknown as TextosLei));
  return promessa;
}

export function useTextosLei(): TextosLei | undefined {
  const [t, setT] = useState(cache);
  useEffect(() => {
    if (!t) carregarTextos().then(setT).catch(() => undefined);
  }, [t]);
  return t;
}

/** Texto corrido (para flashcards): parágrafos separados por linha. */
export function textoCorrido(a: TextoArtigo): string {
  return a.p.filter(([c]) => c !== 'rub').map(([, t]) => t).join('\n');
}

/** Rótulo do começo do parágrafo para pôr em negrito: "Art. 5º", "§ 1º", "Parágrafo único", "I -", "a)". */
export function separarRotulo(t: string): [string, string] {
  const m = t.match(/^((?:Art\.|Artigo)\s*[\d.]+\s*[ºo°]?(?:-[A-Z])?\s*[-–.]?|§+\s*\d+\s*[ºo°]?(?:-[A-Z])?\s*[-–.]?|Parágrafo único\s*[-–.]?|[IVXLC]+\s*[-–]|[a-z]\))\s*/);
  return m ? [m[0], t.slice(m[0].length)] : ['', t];
}
