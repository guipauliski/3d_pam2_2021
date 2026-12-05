import { describe, expect, it } from 'vitest';
import {
  adiarDia, faseDoDia, fasesPadrao, gerarCronograma, mesclarPlano, replanejar, topicosCobertos, validarFases
} from '../src/lib/cronograma';
import { diaDaSemana } from '../src/lib/datas';
import { edital, expandirFaixas, materiaPorId, rotuloArtigo, todosDispositivos } from '../src/lib/edital';
import type { DiaPlano } from '../src/lib/types';

const plano = gerarCronograma(edital);
const porData = (d: string) => plano.find((x) => x.data === d)!;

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
  it('CPP 28-A (ANPP) está na faixa 24–42', () => {
    expect(todosDispositivos.map((d) => d.id)).toContain('cpp:28-A');
  });
  it('ids de dispositivos são únicos', () => {
    const ids = todosDispositivos.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('gerarCronograma por fases', () => {
  it('cobre de 05/12/2026 a 13/03/2027, um item por dia, e termina na véspera', () => {
    expect(plano[0].data).toBe('2026-12-05');
    expect(plano[plano.length - 1].data).toBe('2027-03-13');
    expect(plano[plano.length - 1].tipo).toBe('vespera');
    expect(plano.length).toBe(99);
    expect(new Set(plano.map((d) => d.data)).size).toBe(plano.length);
  });

  it('marca cada dia com a fase certa', () => {
    expect(porData('2026-12-05').fase).toBe('nucleo');
    expect(porData('2026-12-20').fase).toBe('nucleo');
    expect(porData('2026-12-21').fase).toBe('blocoII');
    expect(porData('2027-01-31').fase).toBe('blocoII');
    expect(porData('2027-02-01').fase).toBe('simulados');
  });

  it('núcleo do mandado: só tópicos de CPC/CPP de mandado, CNJ 354, LEF e NSCGJ Cap. VII', () => {
    const nucleo = ['cpc-08', 'cpc-12', 'cpc-13', 'cpc-14', 'cpc-19', 'cpc-20', 'cpc-21', 'cpp-04', 'cpp-05', 'cpp-06', 'cpp-07', 'cpp-08', 'le-01', 'le-02',
      'ns-cap7-1', 'ns-cap7-2', 'ns-cap7-3', 'ns-cap7-4', 'ns-cap7-5', 'ns-cap7-6', 'ns-cap7-7', 'ns-cap7-8'];
    const dias = plano.filter((d) => d.fase === 'nucleo' && d.tipo === 'estudo');
    const topicos = dias.flatMap((d) => d.sessoes.slice(0, 2).map((s) => s.topico!));
    for (const t of topicos) expect(nucleo).toContain(t);
    for (const t of nucleo) expect(topicos, t).toContain(t);
  });

  it('dias de estudo somam 2 h em blocos de até 40 min, com Português e Gerais', () => {
    for (const d of plano.filter((d) => d.tipo === 'estudo' || d.tipo === 'reta_final')) {
      expect(d.sessoes.reduce((s, x) => s + x.minutos, 0)).toBe(120);
      for (const s of d.sessoes) expect(s.minutos).toBeLessThanOrEqual(40);
    }
  });

  it('Português quase todo dia: em todo dia de estudo sem discursiva', () => {
    for (const d of plano.filter((d) => d.tipo === 'estudo' || d.tipo === 'reta_final')) {
      if (d.sessoes.some((s) => s.tipo === 'discursiva')) continue;
      expect(d.sessoes.some((s) => s.materia === 'portugues'), d.data).toBe(true);
    }
  });

  it('discursiva: 2 respostas por semana até 07/03 e nenhuma depois', () => {
    const disc = plano.filter((d) => d.sessoes.some((s) => s.tipo === 'discursiva')).map((d) => d.data);
    expect(disc[0]).toBe('2026-12-06');
    expect(disc.every((d) => d <= '2027-03-07')).toBe(true);
    // semanas completas (seg–dom) entre 07/12 e 07/02 têm exatamente 2 (quarta + domingo)
    for (let seg = '2026-12-07'; seg < '2027-01-31'; ) {
      const fim = new Date(Date.parse(seg) + 6 * 864e5).toISOString().slice(0, 10);
      const n = disc.filter((d) => d >= seg && d <= fim).length;
      expect(n, `semana de ${seg}`).toBe(2);
      seg = new Date(Date.parse(seg) + 7 * 864e5).toISOString().slice(0, 10);
    }
  });

  it('domingos das fases 1 e 2 são revisão semanal; na fase 3 são simulado completo', () => {
    for (const d of plano) {
      if (diaDaSemana(d.data) !== 0 || d.tipo === 'vespera') continue;
      expect(d.tipo, d.data).toBe(d.fase === 'simulados' ? 'simulado' : 'revisao');
    }
  });

  it('tem simulado completo quinzenal nas fases 1 e 2 e semanal na fase 3', () => {
    const antes = plano.filter((d) => d.tipo === 'simulado' && d.fase !== 'simulados').map((d) => d.data);
    expect(antes[0]).toBe('2026-12-12');
    expect(antes.length).toBeGreaterThanOrEqual(4);
    expect(plano.filter((d) => d.tipo === 'simulado' && d.fase === 'simulados').length).toBe(5); // domingos de 07/02 a 07/03
  });

  it('todos os tópicos do edital aparecem ao menos uma vez', () => {
    const vistos = new Set(plano.flatMap((d) => d.sessoes.map((s) => s.topico)).filter(Boolean));
    for (const t of edital.topicos) expect(vistos, t.id).toContain(t.id);
  });

  it('Constitucional e Administrativo começam a fase 2 e são revisados com frequência', () => {
    const primeiro = porData('2026-12-21').sessoes.slice(0, 2).map((s) => s.materia);
    expect(primeiro).toEqual(['constitucional', 'administrativo']);
    const fase2 = plano.filter((d) => d.fase === 'blocoII' && d.tipo === 'estudo').flatMap((d) => d.sessoes.slice(0, 2));
    const n = (m: string) => fase2.filter((s) => s.materia === m).length;
    expect(n('constitucional')).toBeGreaterThan(5); // 5 tópicos + revisões
    expect(n('administrativo')).toBeGreaterThan(3); // 3 tópicos + revisões
    expect(fase2.some((s) => s.materia === 'administrativo' && s.tipo === 'revisao')).toBe(true);
  });

  it('fase 3 revisa por matéria, com as faixas de maior incidência', () => {
    const rev = plano.filter((d) => d.tipo === 'reta_final');
    expect(rev.some((d) => /Normas de Serviço da Corregedoria \(9 q\.\)/.test(d.sessoes[0].descricao))).toBe(true);
    expect(rev.some((d) => /Estatuto dos Servidores de SP \(11 q\.\)/.test(d.sessoes[0].descricao))).toBe(true);
  });

  it('as fases são editáveis', () => {
    const fases = fasesPadrao().map((f) => (f.id === 'nucleo' ? { ...f, fim: '2026-12-27' } : f.id === 'blocoII' ? { ...f, inicio: '2026-12-28' } : f));
    expect(validarFases(fases)).toEqual([]);
    const p = gerarCronograma(edital, { fases });
    expect(p.find((d) => d.data === '2026-12-24')!.fase).toBe('nucleo');
    expect(faseDoDia('2026-12-28', fases)).toBe('blocoII');
    expect(validarFases(fases.map((f) => (f.id === 'nucleo' ? { ...f, fim: '2027-01-05' } : f))).length).toBeGreaterThan(0);
  });
});

describe('preservação do progresso ao regerar', () => {
  // Plano "antigo" (versão 1) começava em 30/11 e tinha conteúdo diferente.
  const antigo: DiaPlano[] = [
    { data: '2026-11-30', tipo: 'estudo', titulo: 'Velho 30/11', feito: true, anotacoes: '', sessoes: [{ id: 's', minutos: 40, tipo: 'teoria', titulo: 'x', descricao: '', topico: 'cpc-01', feita: true }] },
    { data: '2026-12-01', tipo: 'estudo', titulo: 'Velho 01/12 (não feito)', feito: false, anotacoes: '', sessoes: [] },
    { data: '2026-12-02', tipo: 'estudo', titulo: 'Velho 02/12 (anotado)', feito: false, anotacoes: 'minha nota', sessoes: [] },
    { data: '2026-12-05', tipo: 'estudo', titulo: 'Velho 05/12 feito', feito: true, anotacoes: 'ok', sessoes: [{ id: 's', minutos: 40, tipo: 'teoria', titulo: 'x', descricao: '', topico: 'cpc-12', feita: true }] },
    { data: '2026-12-07', tipo: 'estudo', titulo: 'Velho 07/12 meio feito', feito: false, anotacoes: '', sessoes: [{ id: 's', minutos: 40, tipo: 'teoria', titulo: 'x', descricao: '', feita: true }] },
    { data: '2026-12-08', tipo: 'estudo', titulo: 'Velho 08/12', feito: false, anotacoes: 'levar código', sessoes: [] }
  ];
  const novo = replanejar(antigo, fasesPadrao());
  const dia = (d: string) => novo.find((x) => x.data === d);

  it('mantém intactos os dias feitos (antes e depois de 05/12)', () => {
    expect(dia('2026-11-30')!.titulo).toBe('Velho 30/11');
    expect(dia('2026-12-05')!.titulo).toBe('Velho 05/12 feito');
    expect(dia('2026-12-07')!.titulo).toBe('Velho 07/12 meio feito');
    expect(novo.filter((d) => d.feito).length).toBe(2);
  });
  it('descarta dias antigos não feitos e sem anotação; guarda anotações', () => {
    expect(dia('2026-12-01')).toBeUndefined();
    expect(dia('2026-12-02')!.anotacoes).toBe('minha nota');
    expect(dia('2026-12-08')!.anotacoes).toBe('levar código');
    expect(dia('2026-12-08')!.fase).toBe('nucleo');
  });
  it('fica em ordem de data, sem datas repetidas', () => {
    const datas = novo.map((d) => d.data);
    expect([...datas].sort()).toEqual(datas);
    expect(new Set(datas).size).toBe(datas.length);
  });
  it('tópicos já estudados vão para o fim da fila', () => {
    expect(topicosCobertos(antigo)).toEqual(new Set(['cpc-01', 'cpc-12']));
    const primeiroNovo = novo.find((d) => d.data === '2026-12-08')!;
    expect(primeiroNovo.sessoes.map((s) => s.topico)).not.toContain('cpc-12');
  });
  it('mesclar duas vezes não muda nada', () => {
    expect(mesclarPlano(novo, gerarCronograma(edital))).toEqual(mesclarPlano(novo, gerarCronograma(edital)));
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
    expect(novoEstudos[0].sessoes[0].id.startsWith(novoEstudos[0].data)).toBe(true);
  });
  it('não adia dia já concluído', () => {
    const d0 = plano.find((d) => d.tipo === 'estudo')!;
    const marcado = plano.map((d) => (d.data === d0.data ? { ...d, feito: true } : d));
    expect(adiarDia(marcado, d0.data).plano).toBe(marcado);
  });
});

describe('matérias do edital', () => {
  it('EPD é prioridade no Bloco III', () => {
    for (const id of ['epd-01', 'epd-02', 'epd-03']) expect(edital.topicos.find((t) => t.id === id)!.prioridade).toBe(true);
    expect(materiaPorId.atualidades.bloco).toBe('III');
  });
});
