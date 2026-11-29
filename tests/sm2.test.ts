import { describe, expect, it } from 'vitest';
import { novoCartao, revisar, vencidos } from '../src/lib/sm2';

const hoje = '2026-12-01';
const base = novoCartao({ frente: 'f', verso: 'v', origem: 'manual', id: 'x' }, hoje);

describe('SM-2', () => {
  it('cartão novo vence hoje', () => {
    expect(base.proxima).toBe(hoje);
    expect(vencidos([base], hoje)).toHaveLength(1);
  });
  it('sequência de acertos: 1 dia, 6 dias, depois × EF', () => {
    const c1 = revisar(base, 4, hoje);
    expect(c1.intervalo).toBe(1);
    expect(c1.proxima).toBe('2026-12-02');
    const c2 = revisar(c1, 4, c1.proxima);
    expect(c2.intervalo).toBe(6);
    const c3 = revisar(c2, 4, c2.proxima);
    expect(c3.intervalo).toBe(Math.round(6 * c2.ef));
  });
  it('erro reinicia o cartão e reduz a facilidade', () => {
    const c = revisar(revisar(revisar(base, 5, hoje), 5, hoje), 1, hoje);
    expect(c.repeticoes).toBe(0);
    expect(c.intervalo).toBe(1);
    expect(c.ef).toBeLessThan(2.7);
  });
  it('EF nunca fica abaixo de 1,3', () => {
    let c = base;
    for (let i = 0; i < 20; i++) c = revisar(c, 0, hoje);
    expect(c.ef).toBe(1.3);
  });
  it('"fácil" aumenta EF, "difícil" diminui', () => {
    expect(revisar(base, 5, hoje).ef).toBeGreaterThan(2.5);
    expect(revisar(base, 3, hoje).ef).toBeLessThan(2.5);
    expect(revisar(base, 4, hoje).ef).toBe(2.5);
  });
});
