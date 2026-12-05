import { describe, expect, it } from 'vitest';
import { VERSAO, dadosIniciais, migrarDados } from '../src/lib/dados';
import type { DiaPlano } from '../src/lib/types';

const diaV1 = (data: string, feito: boolean, extra: Partial<DiaPlano> = {}): DiaPlano => ({
  data, tipo: 'estudo', titulo: `v1 ${data}`, feito, anotacoes: '',
  sessoes: [{ id: `${data}-s1`, minutos: 40, tipo: 'teoria', titulo: 'x', descricao: '', topico: 'cpc-13', feita: feito }], ...extra
});

// Formato salvo pela versão 1 (sem fases, checklist e configurações).
const v1 = {
  versao: 1,
  plano: [diaV1('2026-11-30', true), diaV1('2026-12-01', true), diaV1('2026-12-02', false), diaV1('2026-12-05', true), diaV1('2026-12-09', false, { anotacoes: 'nota' })],
  artigos: { 'cpc:249': { status: 'dominado', texto: 'texto colado' } },
  extras: [], questoesImportadas: [], ocultarExemplos: true,
  tentativas: { q1: [{ data: '2026-12-01', marcada: 'A', correta: true }] },
  simulados: [], redacoes: [{ id: 'r1', tema: 'disc-hora-certa', data: '2026-12-01', texto: 't', checklist: {}, nota: 30, duracaoSeg: 60 }],
  flashcards: [], noticias: [{ id: 'n1', data: '2026-11-20', tema: 'x', resumo: 'y', fonte: 'Folha', tags: [] }],
  notasTopico: { 'cpc-13': 'resumo' }, diasEstudados: ['2026-11-30', '2026-12-01']
};

describe('migração v1 → v2', () => {
  const m = migrarDados(JSON.parse(JSON.stringify(v1)), 1);

  it('marca a versão atual e cria os campos novos com padrão', () => {
    expect(m.versao).toBe(VERSAO);
    expect(VERSAO).toBe(2);
    expect(m.fases.map((f) => f.id)).toEqual(['nucleo', 'blocoII', 'simulados', 'discursiva']);
    expect(m.checklistVunesp).toEqual({});
    expect(m.configSimulado.distribuicao.penal).toBe(6);
    expect(m.configSimulado.minutosObjetiva).toBe(200);
    expect(m.configSimulado.minutosTotal).toBe(300);
    expect(m.configDiscursiva).toEqual({ linhas: 30, valorPorQuestao: 20, metaSemanal: 2 });
  });

  it('preserva todo o progresso que não é cronograma', () => {
    expect(m.artigos).toEqual(v1.artigos);
    expect(m.tentativas).toEqual(v1.tentativas);
    expect(m.redacoes).toEqual(v1.redacoes);
    expect(m.noticias).toEqual(v1.noticias);
    expect(m.notasTopico).toEqual(v1.notasTopico);
    expect(m.diasEstudados).toEqual(v1.diasEstudados);
    expect(m.ocultarExemplos).toBe(true);
  });

  it('regera o cronograma a partir de 05/12 sem apagar os dias feitos', () => {
    const feitos = m.plano.filter((d) => d.feito).map((d) => [d.data, d.titulo]);
    expect(feitos).toEqual([['2026-11-30', 'v1 2026-11-30'], ['2026-12-01', 'v1 2026-12-01'], ['2026-12-05', 'v1 2026-12-05']]);
    expect(m.plano.find((d) => d.data === '2026-12-02')).toBeUndefined();
    expect(m.plano.find((d) => d.data === '2026-12-09')!.anotacoes).toBe('nota');
    expect(m.plano.find((d) => d.data === '2026-12-07')!.fase).toBe('nucleo');
    expect(m.plano.at(-1)!.data).toBe('2027-03-13');
  });

  it('dados já na versão 2 não são regerados', () => {
    const de = migrarDados(m, 2);
    expect(de.plano).toEqual(m.plano);
  });

  it('backup incompleto ou vazio vira dados iniciais válidos', () => {
    expect(migrarDados(undefined, 1)).toEqual(dadosIniciais());
    const parcial = migrarDados({ configSimulado: { minutosObjetiva: 180 } }, 2);
    expect(parcial.configSimulado.minutosObjetiva).toBe(180);
    expect(parcial.configSimulado.distribuicao.leg_especial).toBe(6);
  });

  it('backup JSON exportado na v1 continua compatível (formato { app, dados })', () => {
    const arquivo = JSON.stringify({ app: 'oj-tjsp', exportadoEm: '2026-12-01T10:00:00Z', dados: v1 });
    const j = JSON.parse(arquivo);
    const r = migrarDados(j.dados, j.dados.versao);
    expect(r.versao).toBe(2);
    expect(r.plano.filter((d) => d.feito).length).toBe(3);
  });
});
