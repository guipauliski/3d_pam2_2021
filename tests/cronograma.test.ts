import { describe, expect, it } from 'vitest';
import { adiarDia, gerarCronograma } from '../src/lib/cronograma';
import { diaDaSemana } from '../src/lib/datas';
import { edital, expandirFaixas, materiaPorId, rotuloArtigo, todosDispositivos } from '../src/lib/edital';

const plano = gerarCronograma(edital);

describe('expansão de artigos', () => {
  it('expande faixas e mantém artigos com letra', () => {
    expect(expandirFaixas(['1-3', '311-A', '196, inciso XX'])).toEqual(['1', '2', '3', '311-A', '196, inciso XX']);
  });
  it('formata rótulos', () => {
    expect(rotuloArtigo('1')).toBe('Art. 1º');
    expect(rotuloArtigo('1091-A')).toBe('Art. 1.091-A');
    expect(rotuloArtigo('Lei inteira')).toBe('Lei inteira');
  });
  it('NSCGJ Cap. VII tem os arts. 994 a 1.091-A', () => {
    const ns = todosDispositivos.filter((d) => d.lei === 'nscgj').map((d) => d.ref);
    for (const r of ['994', '1050', '1091', '1091-A']) expect(ns).toContain(r);
  });
  it('ids de dispositivos são únicos', () => {
    const ids = todosDispositivos.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('gerarCronograma', () => {
  it('cobre de 30/11/2026 a 13/03/2027, um item por dia', () => {
    expect(plano[0].data).toBe('2026-11-30');
    expect(plano[plano.length - 1].data).toBe('2027-03-13');
    expect(plano.length).toBe(104);
    expect(new Set(plano.map((d) => d.data)).size).toBe(plano.length);
  });

  it('dias de estudo somam 2 h em blocos de até 40 min', () => {
    for (const d of plano.filter((d) => d.tipo === 'estudo')) {
      expect(d.sessoes.reduce((s, x) => s + x.minutos, 0)).toBe(120);
      for (const s of d.sessoes) expect(s.minutos).toBeLessThanOrEqual(40);
    }
  });

  it('domingos antes da reta final são revisão semanal', () => {
    const antes = plano.filter((d) => d.data < '2027-02-28');
    for (const d of antes) if (diaDaSemana(d.data) === 0) expect(d.tipo).toBe('revisao');
  });

  it('tem simulado completo quinzenal', () => {
    const sims = plano.filter((d) => d.tipo === 'simulado' && d.data < '2027-02-28').map((d) => d.data);
    expect(sims.length).toBeGreaterThanOrEqual(6);
    expect(sims[0]).toBe('2026-12-12');
  });

  it('últimas 2 semanas só têm revisão/simulado/véspera', () => {
    const reta = plano.filter((d) => d.data >= '2027-02-28');
    expect(reta.length).toBe(14);
    for (const d of reta) expect(['reta_final', 'simulado', 'vespera']).toContain(d.tipo);
    expect(reta[reta.length - 1].tipo).toBe('vespera');
  });

  it('todos os tópicos do Bloco II e de Português aparecem ao menos uma vez', () => {
    const vistos = new Set(plano.flatMap((d) => d.sessoes.map((s) => s.topico)).filter(Boolean));
    const exigidos = edital.topicos.filter((t) => ['I', 'II'].includes(materiaPorId[t.materia].bloco));
    for (const t of exigidos) expect(vistos, t.id).toContain(t.id);
  });

  it('CPC, CPP e NSCGJ recebem mais dias que as demais matérias do Bloco II', () => {
    const cont: Record<string, number> = {};
    for (const d of plano) if (d.tipo === 'estudo') {
      const m = d.sessoes[0].materia!;
      cont[m] = (cont[m] ?? 0) + 1;
    }
    for (const fav of ['processo_civil', 'processo_penal', 'nscgj']) {
      for (const outra of ['constitucional', 'administrativo', 'leg_especial', 'civil']) {
        expect(cont[fav], `${fav} vs ${outra}`).toBeGreaterThan(cont[outra]);
      }
    }
  });
});

describe('adiarDia', () => {
  it('empurra o conteúdo para o próximo dia de estudo e preserva revisões', () => {
    const d0 = plano.find((d) => d.tipo === 'estudo')!;
    const estudos = plano.filter((d) => d.tipo === 'estudo');
    const { plano: novo, descartado } = adiarDia(plano, d0.data);
    const novoEstudos = novo.filter((d) => d.tipo === 'estudo');
    expect(novo.find((d) => d.data === d0.data)!.tipo).toBe('folga');
    expect(novoEstudos[0].titulo).toBe(estudos[0].titulo);
    expect(novoEstudos[1].titulo).toBe(estudos[1].titulo);
    expect(descartado).toBe(estudos[estudos.length - 1].titulo);
    expect(novo.filter((d) => d.tipo === 'revisao').map((d) => d.data)).toEqual(plano.filter((d) => d.tipo === 'revisao').map((d) => d.data));
    // ids de sessão acompanham a nova data
    expect(novoEstudos[0].sessoes[0].id.startsWith(novoEstudos[0].data)).toBe(true);
  });
  it('não adia dia já concluído', () => {
    const d0 = plano.find((d) => d.tipo === 'estudo')!;
    const marcado = plano.map((d) => (d.data === d0.data ? { ...d, feito: true } : d));
    expect(adiarDia(marcado, d0.data).plano).toBe(marcado);
  });
});
