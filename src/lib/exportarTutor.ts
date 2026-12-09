// Gera um material em Markdown para usar como base de conhecimento em um tutor externo
// (DeepTutor, NotebookLM, Claude Projects…): edital, textos de lei colados, anotações e caderno de erros.
import { dispositivosDoTopico, edital, leiPorId, materiaPorId, resumoArtigos } from './edital';
import { ROTULO_ACAO, ROTULO_NIVEL, proximosPassos, trilhaCompleta, type EntradaDominio } from './dominio';
import type { Questao } from './types';

export interface EntradaMaterial extends EntradaDominio {
  notasTopico: Record<string, string>;
}

/** Um arquivo .md por matéria + um de perfil do aluno. */
export interface ArquivoMaterial { nome: string; conteudo: string }

function questaoErrada(q: Questao, marcada: string): string {
  const f = q.fundamento_por_alternativa?.[q.gabarito];
  return [
    `#### ${q.id}`,
    q.enunciado,
    '',
    ...(['A', 'B', 'C', 'D', 'E'] as const).map((l) => `- ${l}) ${q.alternativas[l]}`),
    '',
    `Marquei **${marcada}**; gabarito **${q.gabarito}**.`,
    q.explicacao_conceito && `Conceito: ${q.explicacao_conceito}`,
    q.explicacao_raciocinio && `Raciocínio: ${q.explicacao_raciocinio}`,
    f?.texto_legal && `Fundamento: ${f.texto_legal}`,
    ''
  ].filter((x): x is string => typeof x === 'string').join('\n');
}

export function gerarMaterial(e: EntradaMaterial): ArquivoMaterial[] {
  const arquivos: ArquivoMaterial[] = [];
  const c = edital.concurso;

  for (const m of edital.materias) {
    const ts = edital.topicos.filter((t) => t.materia === m.id);
    const linhas: string[] = [`# ${m.nome}`, '', `${c.nome} – ${c.edital} (${c.banca}). Bloco ${m.bloco}.`, ''];
    for (const t of ts) {
      linhas.push(`## ${t.nome}${t.prioridade ? ' (prioridade)' : ''}`);
      const resumo = resumoArtigos(t);
      if (resumo) linhas.push(`Dispositivos cobrados: ${resumo}.`);
      const nota = e.notasTopico[t.id]?.trim();
      if (nota) linhas.push('', '### Minhas anotações', nota);

      const ds = [...dispositivosDoTopico(t), ...e.extras.filter((x) => x.topico === t.id)];
      const comTexto = ds.filter((d) => e.artigos[d.id]?.texto?.trim());
      if (comTexto.length) {
        linhas.push('', `### Texto oficial (${leiPorId[t.lei!]?.nome ?? t.lei})`);
        for (const d of comTexto) linhas.push('', `**${d.rotulo}**`, e.artigos[d.id]!.texto!.trim());
      }

      const erradas = e.banco
        .filter((q) => q.topico === t.id)
        .map((q) => ({ q, ult: e.tentativas[q.id]?.at(-1) }))
        .filter((x) => x.ult && !x.ult.correta);
      if (erradas.length) {
        linhas.push('', '### Questões que errei');
        for (const { q, ult } of erradas) linhas.push('', questaoErrada(q, ult!.marcada));
      }
      linhas.push('');
    }
    // Questões erradas sem tópico ficam no fim da matéria.
    const semTopico = e.banco
      .filter((q) => q.materia === m.id && !q.topico)
      .map((q) => ({ q, ult: e.tentativas[q.id]?.at(-1) }))
      .filter((x) => x.ult && !x.ult.correta);
    if (semTopico.length) {
      linhas.push('## Outras questões que errei');
      for (const { q, ult } of semTopico) linhas.push('', questaoErrada(q, ult!.marcada));
    }
    arquivos.push({ nome: `${String(edital.materias.indexOf(m) + 1).padStart(2, '0')}-${m.id}.md`, conteudo: linhas.join('\n').trim() + '\n' });
  }

  const trilha = trilhaCompleta(e);
  const perfil = [
    '# Perfil do aluno',
    '',
    `Concurso: ${c.nome} – ${c.edital}, banca ${c.banca}. Prova em ${c.dataProva.split('-').reverse().join('/')} (${c.periodoProva}).`,
    `Legislação cobrada: vigente até ${c.legislacaoVigenteAte}.`,
    '',
    'Blocos: ' + edital.blocos.map((b) => `${b.nome} (${b.questoes} q.${b.eliminatorio ? `, mínimo ${b.minimoAcertos}` : ''})`).join('; ') + '.',
    '',
    '## Onde estou mais fraco (próximos passos)',
    ...proximosPassos(trilha, 10).map((d) =>
      `- ${materiaPorId[d.topico.materia]?.nome} – ${d.topico.nome}: ${d.pontuacao}/100 (${ROTULO_NIVEL[d.nivel]}). Sugestão: ${ROTULO_ACAO[d.acao]}.`),
    '',
    '## Domínio por tópico',
    '| Matéria | Tópico | Domínio | Lei seca | Acerto (respondidas) |',
    '|---|---|---|---|---|',
    ...trilha.map((d) =>
      `| ${materiaPorId[d.topico.materia]?.nome} | ${d.topico.nome} | ${d.pontuacao} | ${d.artigos ? `${d.leitura}%` : '–'} | ${d.respondidas ? `${d.acerto}% (${d.respondidas})` : '–'} |`),
    '',
    '## Como quero ser ajudado',
    '- Explique pela letra da lei, citando o artigo, como a VUNESP cobra.',
    '- Crie questões de múltipla escolha (A–E) no estilo VUNESP, com o fundamento legal de cada alternativa.',
    '- Use o texto oficial que colei nos arquivos das matérias. Se faltar o texto, avise em vez de inventar.'
  ];
  arquivos.unshift({ nome: '00-perfil-do-aluno.md', conteudo: perfil.join('\n') + '\n' });
  return arquivos;
}

/** Junta todos os arquivos em um só .md (mais fácil de enviar pelo celular). */
export function materialUnico(arquivos: ArquivoMaterial[]): string {
  return arquivos.map((a) => a.conteudo).join('\n\n---\n\n');
}
