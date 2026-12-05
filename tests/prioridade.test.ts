import { describe, expect, it } from 'vitest';
import textos from '../src/data/textos-lei.json';
import { FAIXAS, anosPorDispositivo } from '../src/lib/incidencia';
import { CONTEUDO, chancePorFaixa, classificar, nivelDaChance, nivelPorArtigo } from '../src/lib/prioridade';

describe('conteúdo obrigatório por chance de cair', () => {
  it('toda faixa tem chance entre 0 e 1, e faixa que nunca caiu não fica com zero', () => {
    for (const f of FAIXAS) {
      const p = chancePorFaixa.get(f.id)!;
      expect(p).toBeGreaterThan(0);
      expect(p).toBeLessThanOrEqual(1);
    }
  });
  it('mais incidência na mesma matéria = mais chance', () => {
    expect(chancePorFaixa.get('le-d')!).toBeGreaterThan(chancePorFaixa.get('le-a')!);
    expect(chancePorFaixa.get('adm-a')!).toBeGreaterThan(chancePorFaixa.get('adm-b')!);
    expect(chancePorFaixa.get('pc-2b')!).toBeLessThan(chancePorFaixa.get('pc-1')!);
  });
  it('limiares dos níveis', () => {
    expect([0.7, 0.69, 0.55, 0.54, 0.35, 0.34].map(nivelDaChance)).toEqual([3, 2, 2, 1, 1, 0]);
  });
  it('artigo que caiu nos dois anos é sempre obrigatório; que caiu nunca fica abaixo de quem nunca caiu na mesma faixa', () => {
    for (const c of CONTEUDO) {
      const anos = anosPorDispositivo.get(c.d.id);
      if (anos?.length === 2) expect(c.nivel).toBe(3);
    }
    const f = FAIXAS.find((x) => x.id === 'pc-1')!;
    const caiu = classificar({ id: 'cpc:1', lei: 'cpc', topico: '', ref: '1', rotulo: '' }, f);
    const nunca = classificar({ id: 'cpc:zzz', lei: 'cpc', topico: '', ref: '999', rotulo: '' }, f);
    expect(caiu.nivel).toBeGreaterThanOrEqual(nunca.nivel);
  });
  it('classifica cada artigo uma vez, em ordem de prioridade, e todos têm texto embutido', () => {
    expect(nivelPorArtigo.size).toBe(CONTEUDO.length);
    for (let i = 1; i < CONTEUDO.length; i++) expect(CONTEUDO[i - 1].nivel).toBeGreaterThanOrEqual(CONTEUDO[i].nivel);
    const sem = CONTEUDO.filter((c) => c.nivel === 3 && !(textos as Record<string, unknown>)[c.d.id]).map((c) => c.d.id);
    expect(sem).toEqual([]);
    const obrig = CONTEUDO.filter((c) => c.nivel === 3).length;
    expect(obrig).toBeGreaterThan(50);
    expect(obrig).toBeLessThan(CONTEUDO.length / 4);
  });
});
