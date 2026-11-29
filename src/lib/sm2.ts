// Repetição espaçada – algoritmo SM-2 (SuperMemo 2), o mesmo princípio do Anki.
import { somarDias } from './datas';
import type { Flashcard } from './types';

/** Qualidade da resposta: 0 = branco total ... 5 = perfeito. Os botões da tela usam 1, 3, 4 e 5. */
export type Qualidade = 0 | 1 | 2 | 3 | 4 | 5;

export const BOTOES_REVISAO: { q: Qualidade; rotulo: string; dica: string }[] = [
  { q: 1, rotulo: 'Errei', dica: 'volta amanhã' },
  { q: 3, rotulo: 'Difícil', dica: 'lembrei com esforço' },
  { q: 4, rotulo: 'Bom', dica: 'lembrei' },
  { q: 5, rotulo: 'Fácil', dica: 'na ponta da língua' }
];

export function novoCartao(
  dados: Pick<Flashcard, 'frente' | 'verso' | 'origem'> & Partial<Flashcard>, hoje: string
): Flashcard {
  return {
    id: dados.id ?? `fc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    ef: 2.5, intervalo: 0, repeticoes: 0, proxima: hoje, criadoEm: hoje,
    ...dados
  };
}

/**
 * Aplica uma revisão ao cartão.
 * - q < 3: errou → recomeça (repetições = 0, volta em 1 dia).
 * - q ≥ 3: 1ª vez → 1 dia, 2ª → 6 dias, depois intervalo × fator de facilidade (EF).
 * - EF ajustado pela fórmula do SM-2, nunca abaixo de 1,3.
 */
export function revisar(card: Flashcard, q: Qualidade, hoje: string): Flashcard {
  let { ef, intervalo, repeticoes } = card;
  if (q < 3) {
    repeticoes = 0;
    intervalo = 1;
  } else {
    repeticoes += 1;
    if (repeticoes === 1) intervalo = 1;
    else if (repeticoes === 2) intervalo = 6;
    else intervalo = Math.round(intervalo * ef);
  }
  ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (ef < 1.3) ef = 1.3;
  ef = Math.round(ef * 100) / 100;
  return { ...card, ef, intervalo, repeticoes, proxima: somarDias(hoje, intervalo) };
}

export function vencidos(cards: Flashcard[], hoje: string): Flashcard[] {
  return cards.filter((c) => c.proxima <= hoje).sort((a, b) => a.proxima.localeCompare(b.proxima));
}
