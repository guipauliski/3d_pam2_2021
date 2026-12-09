// Tutor com IA (Claude), opcional. A chave fica só neste aparelho (localStorage) e NÃO entra no backup.
// O app continua 100% funcional sem chave; sem internet, os recursos de IA ficam indisponíveis.
import type Anthropic from '@anthropic-ai/sdk';
import { edital, leiPorId, materiaPorId, resumoArtigos, topicoPorId } from './edital';
import { validarQuestao } from './importacao';
import { LETRAS, type Questao } from './types';

export const MODELO = 'claude-opus-5-5';
const CHAVE_LS = 'oj-ia-chave';

export function lerChave(): string {
  try { return localStorage.getItem(CHAVE_LS) ?? ''; } catch { return ''; }
}
export function salvarChave(chave: string) {
  try {
    if (chave.trim()) localStorage.setItem(CHAVE_LS, chave.trim());
    else localStorage.removeItem(CHAVE_LS);
  } catch { /* sem armazenamento */ }
}
export function iaConfigurada(): boolean {
  return Boolean(lerChave());
}

// O SDK só é baixado quando o tutor é usado (o app continua leve e offline para quem não usa IA).
let sdk: typeof import('@anthropic-ai/sdk') | undefined;

async function cliente(): Promise<Anthropic> {
  const apiKey = lerChave();
  if (!apiKey) throw new ErroIA('Configure sua chave da API em Mais → Configurações → Tutor IA.');
  try {
    sdk ??= await import('@anthropic-ai/sdk');
  } catch {
    throw new ErroIA('Não foi possível carregar o tutor. Verifique a internet e tente de novo.');
  }
  // Não há servidor: a chamada sai direto do navegador. A chave é sua e fica só neste aparelho.
  return new sdk.default({ apiKey, dangerouslyAllowBrowser: true });
}

export class ErroIA extends Error {}

/** Traduz os erros da API para mensagens em português. */
export function mensagemDeErro(e: unknown): string {
  if (e instanceof ErroIA) return e.message;
  const Anthropic = sdk?.default;
  if (!Anthropic) return (e as Error)?.message ?? String(e);
  if (e instanceof Anthropic.AuthenticationError) return 'Chave da API inválida. Confira em Configurações → Tutor IA.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'Sua chave não tem permissão para usar este modelo.';
  if (e instanceof Anthropic.RateLimitError) return 'Limite de uso atingido. Espere um pouco e tente de novo.';
  if (e instanceof Anthropic.BadRequestError) return `Pedido recusado pela API: ${e.message}`;
  if (e instanceof Anthropic.APIConnectionError) return 'Sem conexão com a API. Verifique a internet.';
  if (e instanceof Anthropic.APIError) return `Erro da API (${e.status ?? '?'}): ${e.message}`;
  return (e as Error)?.message ?? String(e);
}

const SISTEMA = `Você é um tutor para o concurso de ${edital.concurso.nome} (${edital.concurso.edital}, banca ${edital.concurso.banca}).
Prova: objetiva com Língua Portuguesa, Conhecimentos Específicos (direito e normas da Corregedoria) e Conhecimentos Gerais, além de uma discursiva.
Legislação cobrada: a vigente até ${edital.concurso.legislacaoVigenteAte}.

Como ensinar:
- Responda em português do Brasil, de forma direta e didática, para leitura no celular (parágrafos curtos, listas quando ajudar).
- Ancore tudo na letra da lei: cite lei e artigo (ex.: "CPC, art. 252"). Quando o aluno fornecer o texto oficial, use-o e prefira-o à sua memória.
- Se você não tiver certeza da redação exata de um dispositivo, diga isso e peça ao aluno para conferir no texto oficial. Nunca invente número de artigo.
- Mostre como a VUNESP costuma cobrar o assunto e as pegadinhas comuns.
- Termine, quando fizer sentido, com uma pergunta curta para o aluno testar se entendeu.`;

export type Papel = 'user' | 'assistant';
export interface MensagemTutor { papel: Papel; texto: string }

function verificarRecusa(m: Anthropic.Beta.BetaMessage) {
  if (m.stop_reason === 'refusal') throw new ErroIA('O modelo recusou este pedido. Reformule a pergunta.');
}

/**
 * Conversa com o tutor. `contexto` entra como material de apoio (questão, artigo colado, tópico).
 * O texto chega aos poucos por `aoReceber`.
 */
export async function perguntarTutor(
  historico: MensagemTutor[], contexto: string, aoReceber: (textoAteAgora: string) => void, sinal?: AbortSignal
): Promise<string> {
  const mensagens: Anthropic.Beta.BetaMessageParam[] = historico.map((m) => ({ role: m.papel, content: m.texto }));
  const stream = (await cliente()).beta.messages.stream({
    model: MODELO,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium' },
    system: [
      { type: 'text', text: SISTEMA, cache_control: { type: 'ephemeral' } },
      ...(contexto.trim() ? [{ type: 'text' as const, text: `Material de apoio do aluno:\n\n${contexto.trim()}` }] : [])
    ],
    messages: mensagens
  }, { signal: sinal });
  stream.on('text', (_delta, tudo) => aoReceber(tudo));
  const final = await stream.finalMessage();
  verificarRecusa(final);
  return final.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('');
}

// ---------- Geração de questões ----------

const alternativasSchema = {
  type: 'object', additionalProperties: false, required: [...LETRAS],
  properties: Object.fromEntries(LETRAS.map((l) => [l, { type: 'string' }]))
};
const fundamentoSchema = {
  type: 'object', additionalProperties: false, required: [...LETRAS],
  properties: Object.fromEntries(LETRAS.map((l) => [l, {
    type: 'object', additionalProperties: false, required: ['texto_legal', 'comentario'],
    properties: { texto_legal: { type: 'string' }, comentario: { type: 'string' } }
  }]))
};
export const SCHEMA_QUESTOES = {
  type: 'object', additionalProperties: false, required: ['questoes'],
  properties: {
    questoes: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['enunciado', 'alternativas', 'gabarito', 'explicacao_conceito', 'explicacao_raciocinio', 'fundamento_por_alternativa', 'dispositivos', 'dificuldade'],
        properties: {
          enunciado: { type: 'string' },
          alternativas: alternativasSchema,
          gabarito: { type: 'string', enum: [...LETRAS] },
          explicacao_conceito: { type: 'string' },
          explicacao_raciocinio: { type: 'string' },
          fundamento_por_alternativa: fundamentoSchema,
          dispositivos: { type: 'array', items: { type: 'string' } },
          dificuldade: { type: 'string', enum: ['facil', 'media', 'dificil'] }
        }
      }
    }
  }
};

/** Monta o pedido de questões para um tópico, com os textos oficiais que o aluno colou. */
export function montarPedidoQuestoes(topicoId: string, textos: { rotulo: string; texto: string }[], quantidade: number): string {
  const t = topicoPorId[topicoId];
  if (!t) throw new ErroIA(`Tópico desconhecido: ${topicoId}`);
  const lei = t.lei ? leiPorId[t.lei] : undefined;
  const partes = [
    `Crie ${quantidade} questão(ões) inéditas de múltipla escolha (A a E), no estilo da banca VUNESP, sobre:`,
    `Matéria: ${materiaPorId[t.materia]?.nome}`,
    `Tópico: ${t.nome}`,
    resumoArtigos(t) && `Dispositivos do edital: ${resumoArtigos(t)}`,
    '',
    'Regras:',
    '- Exatamente uma alternativa correta; as erradas devem ser plausíveis (troca de prazo, de sujeito, de exceção, "sempre/nunca").',
    '- Em fundamento_por_alternativa, para CADA letra: texto_legal com o trecho da lei que decide a alternativa (cite lei e artigo) e comentario explicando por que está certa ou errada.',
    lei
      ? `- Em dispositivos, use ids no formato "${lei.id}:NUMERO" (ex.: "${lei.id}:${t.arts?.[0]?.split('-')[0] ?? '1'}").`
      : '- Em dispositivos, deixe a lista vazia se não houver artigo de lei.',
    '- Varie a dificuldade.'
  ];
  if (textos.length) {
    partes.push('', 'Use SOMENTE o texto oficial abaixo como fonte da letra da lei (colado pelo aluno):', '');
    for (const x of textos) partes.push(`${x.rotulo}:`, x.texto.trim(), '');
  } else {
    partes.push('', 'O aluno ainda não colou o texto oficial. Baseie-se na legislação vigente e seja conservador: não cobre detalhes de redação de que você não tenha certeza.');
  }
  return partes.filter((x): x is string => typeof x === 'string').join('\n');
}

/** Converte a resposta do modelo em questões válidas do banco (com id, tópico e origem). */
export function converterQuestoesIA(bruto: unknown, topicoId: string, agora = Date.now()): { itens: Questao[]; erros: string[] } {
  const t = topicoPorId[topicoId];
  const lista = (bruto as { questoes?: unknown[] })?.questoes;
  if (!Array.isArray(lista)) return { itens: [], erros: ['Resposta sem a lista "questoes".'] };
  const itens: Questao[] = [];
  const erros: string[] = [];
  lista.forEach((x, i) => {
    const o = { ...(x as object), id: `ia-${topicoId}-${agora.toString(36)}-${i + 1}`, materia: t?.materia, topico: topicoId, origem: 'gerada por IA – conferir com a lei seca' };
    const r = validarQuestao(o, i);
    if (r.q) itens.push(r.q);
    else if (r.erro) erros.push(r.erro);
  });
  return { itens, erros };
}

export async function gerarQuestoes(topicoId: string, textos: { rotulo: string; texto: string }[], quantidade = 3, sinal?: AbortSignal) {
  const stream = (await cliente()).beta.messages.stream({
    model: MODELO,
    max_tokens: 64000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'high', format: { type: 'json_schema', schema: SCHEMA_QUESTOES } },
    system: [{ type: 'text', text: SISTEMA, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: montarPedidoQuestoes(topicoId, textos, quantidade) }]
  }, { signal: sinal });
  const final = await stream.finalMessage();
  verificarRecusa(final);
  if (final.stop_reason === 'max_tokens') throw new ErroIA('A resposta ficou longa demais. Peça menos questões.');
  const texto = final.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('');
  let json: unknown;
  try { json = JSON.parse(texto); } catch { throw new ErroIA('A IA devolveu um formato inesperado. Tente de novo.'); }
  return converterQuestoesIA(json, topicoId);
}
