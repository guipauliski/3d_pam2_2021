import { describe, expect, it } from 'vitest';
import exemplos from '../src/data/questoes-exemplo.json';
import { calcularDominio, linkDaAcao, nivelDe, proximosPassos, trilhaCompleta, type EntradaDominio } from '../src/lib/dominio';
import { dispositivosDoTopico, edital, topicoPorId } from '../src/lib/edital';
import { gerarMaterial, materialUnico } from '../src/lib/exportarTutor';
import { converterQuestoesIA, montarPedidoQuestoes } from '../src/lib/ia';
import type { DiaPlano, Questao, Tentativa } from '../src/lib/types';

const banco = exemplos as unknown as Questao[];
const vazio: EntradaDominio = { plano: [], artigos: {}, extras: [], tentativas: {}, banco };
const cpc = topicoPorId['cpc-13'];
const artigosCpc = dispositivosDoTopico(cpc);

/** Banco com N questões do tópico cpc-13 e as tentativas pedidas. */
function comQuestoes(acertos: boolean[]): EntradaDominio {
  const base = banco.find((q) => q.topico === 'cpc-13')!;
  const qs = acertos.map((_, i) => ({ ...base, id: `t-${i}` }));
  const tentativas: Record<string, Tentativa[]> = Object.fromEntries(
    acertos.map((c, i) => [`t-${i}`, [{ data: '2026-12-01', marcada: c ? base.gabarito : 'A', correta: c }]])
  );
  return { ...vazio, banco: qs, tentativas };
}

describe('trilha de domínio', () => {
  it('tópico sem nada feito começa em 0 e sugere teoria', () => {
    const d = calcularDominio(cpc, vazio);
    expect(d.pontuacao).toBe(0);
    expect(d.nivel).toBe('iniciar');
    expect(d.acao).toBe('teoria');
    expect(d.artigos).toBe(artigosCpc.length);
  });

  it('teoria + lei toda dominada + 5 acertos = 100', () => {
    const plano: DiaPlano[] = [{ data: '2026-12-01', tipo: 'estudo', titulo: '', feito: true, anotacoes: '', sessoes: [{ id: 's', minutos: 40, tipo: 'teoria', titulo: '', descricao: '', topico: 'cpc-13' }] }];
    const artigos = Object.fromEntries(artigosCpc.map((a) => [a.id, { status: 'dominado' as const }]));
    const d = calcularDominio(cpc, { ...comQuestoes([true, true, true, true, true]), plano, artigos });
    expect(d.pontuacao).toBe(100);
    expect(d.nivel).toBe('dominado');
    expect(d.acao).toBe('manter');
  });

  it('um único acerto não vale como domínio completo (confiança)', () => {
    const um = calcularDominio(cpc, comQuestoes([true]));
    const cinco = calcularDominio(cpc, comQuestoes([true, true, true, true, true]));
    expect(um.acerto).toBe(100);
    expect(um.pontuacao).toBeLessThan(cinco.pontuacao);
  });

  it('com lei lida e acerto baixo, sugere revisar os erros', () => {
    const artigos = Object.fromEntries(artigosCpc.map((a) => [a.id, { status: 'revisado' as const }]));
    const d = calcularDominio(cpc, { ...comQuestoes([false, false, true, false, false]), artigos });
    expect(d.acao).toBe('revisar_erros');
    expect(linkDaAcao(d)).toBe('/revisao');
  });

  it('próximos passos priorizam tópicos não dominados e de maior peso', () => {
    const trilha = trilhaCompleta(vazio);
    expect(trilha).toHaveLength(edital.topicos.length);
    const passos = proximosPassos(trilha, 5);
    expect(passos).toHaveLength(5);
    for (let i = 1; i < passos.length; i++) expect(passos[i - 1].prioridade).toBeGreaterThanOrEqual(passos[i].prioridade);
  });

  it('níveis', () => {
    expect([0, 25, 50, 75, 100].map(nivelDe)).toEqual(['iniciar', 'em_progresso', 'consolidando', 'dominado', 'dominado']);
  });
});

describe('material para tutor externo (DeepTutor)', () => {
  it('gera perfil + um arquivo por matéria com textos colados, anotações e erros', () => {
    const base = banco.find((q) => q.topico === 'cpc-13')!;
    const errada = base.gabarito === 'A' ? 'B' : 'A';
    const arquivos = gerarMaterial({
      ...vazio,
      artigos: { [artigosCpc[3].id]: { status: 'lido', texto: 'Art. 252. Quando, por 2 (duas) vezes…' } },
      notasTopico: { 'cpc-13': 'Hora certa: 2 tentativas + suspeita de ocultação.' },
      tentativas: { [base.id]: [{ data: '2026-12-01', marcada: errada, correta: false }] }
    });
    expect(arquivos[0].nome).toBe('00-perfil-do-aluno.md');
    expect(arquivos).toHaveLength(edital.materias.length + 1);
    const pc = arquivos.find((a) => a.nome.endsWith('processo_civil.md'))!.conteudo;
    expect(pc).toContain('Art. 252. Quando, por 2 (duas) vezes');
    expect(pc).toContain('Hora certa: 2 tentativas');
    expect(pc).toContain(`Marquei **${errada}**; gabarito **${base.gabarito}**`);
    expect(materialUnico(arquivos)).toContain('# Perfil do aluno');
  });
});

describe('geração de questões por IA', () => {
  it('o pedido inclui o texto oficial colado', () => {
    const p = montarPedidoQuestoes('cpc-13', [{ rotulo: 'CPC, Art. 252', texto: 'Texto oficial X' }], 3);
    expect(p).toContain('Crie 3 questão(ões)');
    expect(p).toContain('Texto oficial X');
    expect(p).toContain('"cpc:');
  });

  it('converte a resposta em questões válidas do banco', () => {
    const alt = { A: 'a', B: 'b', C: 'c', D: 'd', E: 'e' };
    const fund = Object.fromEntries(Object.keys(alt).map((l) => [l, { texto_legal: 'CPC, art. 252', comentario: 'x' }]));
    const r = converterQuestoesIA({
      questoes: [
        { enunciado: 'E1', alternativas: alt, gabarito: 'C', explicacao_conceito: 'c', explicacao_raciocinio: 'r', fundamento_por_alternativa: fund, dispositivos: ['cpc:252'], dificuldade: 'media' },
        { enunciado: 'E2', alternativas: { A: 'só uma' }, gabarito: 'A' }
      ]
    }, 'cpc-13', 1000);
    expect(r.itens).toHaveLength(1);
    expect(r.erros).toHaveLength(1);
    const q = r.itens[0];
    expect(q.id).toBe('ia-cpc-13-rs-1');
    expect(q.materia).toBe('processo_civil');
    expect(q.topico).toBe('cpc-13');
    expect(q.bloco).toBe('II');
    expect(q.origem).toMatch(/IA/);
  });

  it('resposta sem lista vira erro, não exceção', () => {
    expect(converterQuestoesIA({}, 'cpc-13').erros[0]).toMatch(/questoes/);
  });
});
