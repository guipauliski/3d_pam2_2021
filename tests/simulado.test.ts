import { describe, expect, it } from 'vitest';
import { faixaDaQuestao } from '../src/lib/incidencia';
import {
  COMPOSICAO_OFICIAL, DISTRIBUICAO_PADRAO, ORDEM_BLOCO_II, chaveOrdem, corrigirSimulado, desempate, escalarDistribuicao, escolherPorFaixa,
  minimoAcertos, montarBlocoII, montarSimulado, notaDiscursiva
} from '../src/lib/simulado';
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

describe('montagem do Bloco II por faixa (Raio-X)', () => {
  function qd(id: string, materia: string, disp?: string, topico?: string): Questao {
    return { ...q(id, materia, 'II'), dispositivos: disp ? [disp] : [], topico };
  }
  // Banco grande: 4 questões por faixa conhecida de cada matéria.
  const banco: Questao[] = [];
  const amostras: Record<string, string[]> = {
    penal: ['cp:2', 'cp:100', 'cp:109', 'cp:121', 'cp:129', 'cp:150', 'cp:296', 'cp:312', 'cp:339'],
    processo_penal: ['cpp:24', 'cpp:62', 'cpp:127', 'cpp:202', 'cpp:243', 'cpp:283', 'cpp:351', 'cpp:406', 'l9099p:61', 'cpp:563'],
    processo_civil: ['cpc:9', 'cpc:43', 'cpc:80', 'cpc:130', 'cpc:154', 'cpc:249', 'cpc:453', 'cpc:830', 'cpc:695', 'cpc:1022', 'l9099c:19'],
    constitucional: ['cf:5', 'cf:18', 'cf:37', 'cf:93', 'cf:127'],
    administrativo: ['l10261:47', 'l8429:9'],
    civil: ['cc:45', 'cc:76', 'cc:158', 'cc:657', 'cc:1197', 'cc:1470', 'cc:1775', 'cc:1997'],
    leg_especial: ['lef:8', 'cnj354:8', 'l11608:Lei_inteira']
  };
  for (const [m, ds] of Object.entries(amostras)) {
    for (const d of ds) for (let k = 0; k < 4; k++) banco.push(qd(`${d}#${k}`, m, d));
  }
  for (let k = 0; k < 6; k++) banco.push(qd(`ns#${k}`, 'nscgj', `nscgj:${1000 + k}`));

  it('distribuição padrão: Penal 6, PP 6, PC 6, Civil 6, Leg. Esp. 6, Const 5, Adm 5 = 40', () => {
    expect(DISTRIBUICAO_PADRAO).toEqual({ penal: 6, processo_penal: 6, processo_civil: 6, constitucional: 5, administrativo: 5, civil: 6, leg_especial: 6 });
    const r = montarBlocoII(banco, 40, DISTRIBUICAO_PADRAO, () => 0.42);
    expect(r.questoes.length).toBe(40);
    const cont: Record<string, number> = {};
    for (const x of r.questoes) { const m = x.materia === 'nscgj' ? 'leg_especial' : x.materia; cont[m] = (cont[m] ?? 0) + 1; }
    expect(cont).toEqual(DISTRIBUICAO_PADRAO);
  });

  it('espalha uma questão por faixa antes de repetir faixa', () => {
    const pen = escolherPorFaixa(banco.filter((x) => x.materia === 'penal'), 6, () => 0.7);
    expect(new Set(pen.map((x) => faixaDaQuestao(x)!.id)).size).toBe(6);
    const adm = escolherPorFaixa(banco.filter((x) => x.materia === 'administrativo'), 5, () => 0.7);
    const f = adm.map((x) => faixaDaQuestao(x)!.id);
    expect(f.filter((x) => x === 'adm-a').length).toBeGreaterThanOrEqual(2);
    expect(f.filter((x) => x === 'adm-b').length).toBeGreaterThanOrEqual(2);
  });

  it('ordena por matéria (ordem da prova) e por artigo crescente dentro da matéria', () => {
    const r = montarBlocoII(banco, 40, DISTRIBUICAO_PADRAO, () => 0.13).questoes;
    const ordem = ORDEM_BLOCO_II;
    const mats = r.map((x) => ordem.indexOf(x.materia === 'nscgj' ? 'leg_especial' : x.materia));
    expect([...mats].sort((a, b) => a - b)).toEqual(mats);
    for (const m of ['penal', 'processo_civil', 'civil']) {
      const keys = r.filter((x) => x.materia === m).map(chaveOrdem);
      const sorted = [...keys].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      expect(keys).toEqual(sorted);
    }
  });

  it('Legislação Especial fecha o bloco na ordem LEF → CNJ 354 → taxa judiciária → NSCGJ', () => {
    const r = montarBlocoII(banco, 40, DISTRIBUICAO_PADRAO, () => 0.5).questoes;
    const le = r.slice(-6).map((x) => faixaDaQuestao(x)!.id);
    // 6 questões em 4 faixas: uma de cada e depois a 2ª da LEF e da CNJ 354, sempre na ordem da prova.
    expect(le).toEqual(['le-a', 'le-a', 'le-b', 'le-b', 'le-c', 'le-d']);
  });

  it('distribuição configurável e escalonada para minissimulados', () => {
    expect(escalarDistribuicao(DISTRIBUICAO_PADRAO, 20)).toEqual({ penal: 3, processo_penal: 3, processo_civil: 3, constitucional: 3, administrativo: 2, civil: 3, leg_especial: 3 });
    const custom = { ...DISTRIBUICAO_PADRAO, penal: 4, processo_civil: 8 };
    const r = montarBlocoII(banco, 40, custom, () => 0.3).questoes;
    expect(r.filter((x) => x.materia === 'processo_civil').length).toBe(8);
  });

  it('completa com sobras quando falta questão numa matéria e avisa o que faltou', () => {
    const pouco = banco.filter((x) => x.materia !== 'constitucional');
    const r = montarBlocoII(pouco, 40, DISTRIBUICAO_PADRAO, () => 0.3);
    expect(r.questoes.length).toBe(40);
    expect(r.faltando).toBe(0);
    const quase = banco.slice(0, 10);
    expect(montarBlocoII(quase, 40).faltando).toBe(30);
  });

  it('simulado completo usa a montagem por faixa no Bloco II', () => {
    const m = montarSimulado(banco, { ESP: 40 }, () => 0.2);
    expect(m.ids.length).toBe(40);
    expect(m.ids.at(-1)!.startsWith('ns#')).toBe(true);
  });

  it('desempate: acertos no Bloco II e em Português', () => {
    const qs = provaCompleta();
    const c = corrigirSimulado(qs, responder(qs, { pt: 9, esp: 25 }));
    const d = desempate(c.porGrupo);
    expect(d.blocoII).toEqual({ grupo: 'ESP', total: 40, acertos: 25 });
    expect(d.portugues).toEqual({ grupo: 'PT', total: 15, acertos: 9 });
  });
});
