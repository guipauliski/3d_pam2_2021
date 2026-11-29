import { describe, expect, it } from 'vitest';
import exemplos from '../src/data/questoes-exemplo.json';
import { importarFlashcardsTexto, importarQuestoesTexto, lerCsv } from '../src/lib/importacao';

describe('importação', () => {
  it('todas as questões-exemplo são válidas', () => {
    const r = importarQuestoesTexto(JSON.stringify(exemplos));
    expect(r.erros).toEqual([]);
    expect(r.itens.length).toBe(exemplos.length);
  });
  it('aponta erros de questão inválida', () => {
    const r = importarQuestoesTexto(JSON.stringify([{ id: 'x', materia: 'inexistente', enunciado: 'e', alternativas: {}, gabarito: 'A' }]));
    expect(r.itens).toHaveLength(0);
    expect(r.erros[0]).toMatch(/matéria/);
  });
  it('lê CSV com aspas e ponto e vírgula', () => {
    const csv = 'id;materia;enunciado;A;B;C;D;E;gabarito\nq1;penal;"Texto; com ""aspas""";a;b;c;d;e;c\n';
    expect(lerCsv(csv)[0].enunciado).toBe('Texto; com "aspas"');
    const r = importarQuestoesTexto(csv, 'q.csv');
    expect(r.erros).toEqual([]);
    expect(r.itens[0].gabarito).toBe('C');
    expect(r.itens[0].bloco).toBe('II');
  });
  it('importa flashcards em CSV', () => {
    const r = importarFlashcardsTexto('frente,verso\nPergunta,Resposta\n', 'f.csv');
    expect(r.itens).toEqual([{ frente: 'Pergunta', verso: 'Resposta', materia: undefined, origem: 'manual' }]);
  });
});
