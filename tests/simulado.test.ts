import { describe, expect, it } from 'vitest';
import { COMPOSICAO_OFICIAL, corrigirSimulado, minimoAcertos, montarSimulado, notaDiscursiva } from '../src/lib/simulado';
import type { Letra, Questao } from '../src/lib/types';

function q(id: string, materia: string, bloco: 'I' | 'II' | 'III'): Questao {
  const alt = { A: 'a', B: 'b', C: 'c', D: 'd', E: 'e' };
  const f = { texto_legal: '', comentario: '' };
  return {
    id, bloco, materia, enunciado: '', alternativas: alt, gabarito: 'A', explicacao_conceito: '', explicacao_raciocinio: '',
    fundamento_por_alternativa: { A: f, B: f, C: f, D: f, E: f }, origem: 'teste'
  };
}

function provaCompleta() {
  const qs: Questao[] = [];
  for (let i = 0; i < 15; i++) qs.push(q(`pt${i}`, 'portugues', 'I'));
  for (let i = 0; i < 40; i++) qs.push(q(`esp${i}`, i % 2 ? 'processo_civil' : 'nscgj', 'II'));
  for (let i = 0; i < 3; i++) qs.push(q(`atu${i}`, 'atualidades', 'III'));
  for (let i = 0; i < 7; i++) qs.push(q(`mat${i}`, i < 3 ? 'matematica' : 'raciocinio', 'III'));
  for (let i = 0; i < 5; i++) qs.push(q(`inf${i}`, 'informatica', 'III'));
  return qs;
}

/** Responde certo as primeiras n questões de cada prefixo. */
function responder(qs: Questao[], certos: Record<string, number>) {
  const r: Record<string, Letra> = {};
  const cont: Record<string, number> = {};
  for (const x of qs) {
    const p = x.id.replace(/\d+$/, '');
    cont[p] = (cont[p] ?? 0) + 1;
    r[x.id] = cont[p] <= (certos[p] ?? 0) ? 'A' : 'B';
  }
  return r;
}

describe('regras do edital', () => {
  it('composição oficial soma 70', () => {
    expect(Object.values(COMPOSICAO_OFICIAL).reduce((a, b) => a + b, 0)).toBe(70);
    expect(COMPOSICAO_OFICIAL).toEqual({ PT: 15, ESP: 40, ATU: 3, MAT: 7, INF: 5 });
  });
  it('mínimos: 8 de 15 e 20 de 40', () => {
    expect(minimoAcertos(15)).toBe(8);
    expect(minimoAcertos(40)).toBe(20);
  });
});

describe('corrigirSimulado', () => {
  const qs = provaCompleta();
  it('habilitado com 8 PT, 20 ESP e nota ≥ 5', () => {
    const c = corrigirSimulado(qs, responder(qs, { pt: 8, esp: 20, atu: 3, mat: 4, inf: 0 }));
    expect(c.acertos).toBe(35);
    expect(c.nota).toBe(5);
    expect(c.habilitado).toBe(true);
  });
  it('eliminado com 7 em Português mesmo com nota alta', () => {
    const c = corrigirSimulado(qs, responder(qs, { pt: 7, esp: 40, atu: 3, mat: 7, inf: 5 }));
    expect(c.nota).toBeGreaterThan(8);
    expect(c.habilitado).toBe(false);
    expect(c.motivos.join()).toMatch(/Portuguesa/);
  });
  it('eliminado com 19 em Específicos', () => {
    const c = corrigirSimulado(qs, responder(qs, { pt: 15, esp: 19, atu: 3, mat: 7, inf: 5 }));
    expect(c.habilitado).toBe(false);
    expect(c.motivos.join()).toMatch(/Específicos/);
  });
  it('eliminado com nota < 5 mesmo passando nos blocos', () => {
    const c = corrigirSimulado(qs, responder(qs, { pt: 8, esp: 20, atu: 0, mat: 0, inf: 0 }));
    expect(c.nota).toBeCloseTo(4, 1);
    expect(c.habilitado).toBe(false);
  });
  it('em branco conta como erro', () => {
    const c = corrigirSimulado(qs, {});
    expect(c.acertos).toBe(0);
    expect(c.nota).toBe(0);
  });
});

describe('montarSimulado', () => {
  it('respeita a composição e avisa quando faltam questões', () => {
    const banco = provaCompleta().slice(0, 30); // 15 PT + 15 ESP
    const m = montarSimulado(banco, COMPOSICAO_OFICIAL, () => 0.3);
    expect(m.ids.length).toBe(30);
    expect(m.faltando).toEqual({ ESP: 25, ATU: 3, MAT: 7, INF: 5 });
  });
});

describe('notaDiscursiva', () => {
  it('converte o checklist para 0–40', () => {
    const crit = ['a', 'b', 'c', 'd'];
    expect(notaDiscursiva({ a: 5, b: 5, c: 5, d: 5 }, crit)).toBe(40);
    expect(notaDiscursiva({ a: 3, b: 3, c: 3, d: 3 }, crit)).toBe(24);
    expect(notaDiscursiva({}, crit)).toBe(0);
  });
});
