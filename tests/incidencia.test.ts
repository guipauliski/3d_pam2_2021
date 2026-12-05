import { describe, expect, it } from 'vitest';
import {
  FAIXAS, MATERIAS_RAIOX, anosPorDispositivo, campeoes, faixaDaQuestao, faixaDoDispositivo, nivelCalor, rotuloCaiu, totalFaixa
} from '../src/lib/incidencia';
import { edital, topicoPorId } from '../src/lib/edital';

describe('dados de incidência (Raio-X do Edital)', () => {
  it('a soma das faixas bate com o observado por matéria (Penal e PP 9, demais 8)', () => {
    for (const m of MATERIAS_RAIOX) {
      const fs = FAIXAS.filter((f) => f.materia === m.id);
      for (const ano of ['2023', '2024'] as const) {
        expect(fs.reduce((s, f) => s + f.incidencia[ano], 0), `${m.id} ${ano}`).toBe(m[ano]);
      }
    }
    expect(MATERIAS_RAIOX.reduce((s, m) => s + m['2023'], 0)).toBe(58);
  });
  it('projeção 2026 soma 40 questões', () => {
    expect(MATERIAS_RAIOX.reduce((s, m) => s + m.projecao2026, 0)).toBe(40);
  });
  it('toda faixa aponta para tópicos existentes', () => {
    for (const f of FAIXAS) for (const t of f.topicos) expect(topicoPorId[t], `${f.id} → ${t}`).toBeDefined();
  });
  it('campeões: Estatuto SP (11), NSCGJ (9), CF 1º–16 (7)', () => {
    expect(campeoes().map((f) => [f.id, totalFaixa(f)])).toEqual([['adm-a', 11], ['le-d', 9], ['cf-a', 7]]);
  });
  it('mapa de calor: 0, 1–2, 3–4, 5+', () => {
    expect([0, 1, 2, 3, 4, 5, 11].map(nivelCalor)).toEqual([0, 1, 1, 2, 2, 3, 3]);
  });
  it('selos "caiu em"', () => {
    expect(rotuloCaiu(anosPorDispositivo.get('cp:8'))).toBe('Caiu em 2023');
    expect(rotuloCaiu(anosPorDispositivo.get('cp:2'))).toBe('Caiu em 2024');
    expect(rotuloCaiu(anosPorDispositivo.get('cnj354:8'))).toBe('Caiu nos dois');
    expect(rotuloCaiu(anosPorDispositivo.get('cpp:28-A'))).toBe('Caiu em 2024');
    expect(rotuloCaiu(anosPorDispositivo.get('cp:13'))).toBeUndefined();
  });
  it('acha a faixa de artigos, preferindo o intervalo mais estreito', () => {
    expect(faixaDoDispositivo('cpc:695')!.id).toBe('pc-8'); // procedimentos especiais, não execução
    expect(faixaDoDispositivo('cpc:830')!.id).toBe('pc-7');
    expect(faixaDoDispositivo('cp:311-A')!.id).toBe('pen-7');
    expect(faixaDoDispositivo('nscgj:1050')!.id).toBe('le-d');
    expect(faixaDoDispositivo('l11608:Lei_inteira')!.id).toBe('le-c');
    expect(faixaDoDispositivo('cp:200')).toBeUndefined();
  });
  it('acha a faixa de uma questão pelo dispositivo ou pelo tópico', () => {
    expect(faixaDaQuestao({ dispositivos: ['cpp:362'] })!.id).toBe('pp-7');
    expect(faixaDaQuestao({ topico: 'cf-02' })!.id).toBe('cf-a');
    expect(faixaDaQuestao({ topico: 'le-03' })!.id).toBe('le-c');
  });
  it('todo tópico do Bloco II está em alguma faixa', () => {
    const cobertos = new Set(FAIXAS.flatMap((f) => f.topicos));
    for (const t of edital.topicos.filter((t) => ['penal', 'processo_penal', 'processo_civil', 'constitucional', 'administrativo', 'civil', 'leg_especial', 'nscgj'].includes(t.materia))) {
      expect(cobertos, t.id).toContain(t.id);
    }
  });
});
