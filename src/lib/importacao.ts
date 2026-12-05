// Validação e conversão de questões/flashcards importados (JSON ou CSV).
import { materiaPorId } from './edital';
import { ARMADILHAS, LETRAS, TIPOS_QUESTAO, type Armadilha, type Flashcard, type Letra, type Questao, type TipoQuestao } from './types';

export interface ResultadoImportacao<T> { itens: T[]; erros: string[] }

/** Lê CSV com separador ";" ou "," (detecta pela 1ª linha) e aspas duplas. */
export function lerCsv(texto: string): Record<string, string>[] {
  const limpo = texto.replace(/^﻿/, '');
  const primeira = limpo.split(/\r?\n/, 1)[0] ?? '';
  const sep = (primeira.match(/;/g)?.length ?? 0) >= (primeira.match(/,/g)?.length ?? 0) ? ';' : ',';
  const linhas: string[][] = [];
  let campo = '';
  let linha: string[] = [];
  let aspas = false;
  for (let i = 0; i < limpo.length; i++) {
    const c = limpo[i];
    if (aspas) {
      if (c === '"' && limpo[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && limpo[i + 1] === '\n') i++;
      linha.push(campo); campo = '';
      if (linha.some((x) => x.trim() !== '')) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((x) => x.trim() !== '')) linhas.push(linha);
  const [cab, ...resto] = linhas;
  if (!cab) return [];
  const chaves = cab.map((h) => h.trim());
  return resto.map((l) => Object.fromEntries(chaves.map((k, i) => [k, (l[i] ?? '').trim()])));
}

/** Converte uma linha de CSV no formato de questão. Colunas: ver README. */
export function questaoDeCsv(r: Record<string, string>): unknown {
  const alt = Object.fromEntries(LETRAS.map((l) => [l, r[l] ?? '']));
  const fund = Object.fromEntries(
    LETRAS.map((l) => [l, { texto_legal: r[`${l}_texto_legal`] ?? '', comentario: r[`${l}_comentario`] ?? '' }])
  );
  return {
    id: r.id, bloco: r.bloco, materia: r.materia, topico: r.topico || undefined,
    dispositivos: r.dispositivos ? r.dispositivos.split('|').map((x) => x.trim()).filter(Boolean) : [],
    enunciado: r.enunciado, alternativas: alt, gabarito: (r.gabarito ?? '').toUpperCase(),
    explicacao_conceito: r.explicacao_conceito ?? '', explicacao_raciocinio: r.explicacao_raciocinio ?? '',
    fundamento_por_alternativa: fund, dificuldade: r.dificuldade || undefined, origem: r.origem || 'autoral estilo VUNESP',
    tipo: r.tipo || undefined, armadilha: r.armadilha || undefined
  };
}

export function validarQuestao(x: unknown, i: number): { q?: Questao; erro?: string } {
  const pos = `Item ${i + 1}`;
  if (!x || typeof x !== 'object') return { erro: `${pos}: não é um objeto` };
  const o = x as Record<string, unknown>;
  const falta = ['id', 'materia', 'enunciado', 'alternativas', 'gabarito'].filter((k) => !o[k]);
  if (falta.length) return { erro: `${pos}: faltam campos ${falta.join(', ')}` };
  const materia = String(o.materia);
  if (!materiaPorId[materia]) return { erro: `${pos} (${o.id}): matéria "${materia}" não existe no edital` };
  const alternativas = o.alternativas as Record<string, string>;
  const faltaAlt = LETRAS.filter((l) => !alternativas?.[l]);
  if (faltaAlt.length) return { erro: `${pos} (${o.id}): faltam alternativas ${faltaAlt.join(', ')}` };
  const gabarito = String(o.gabarito).toUpperCase() as Letra;
  if (!LETRAS.includes(gabarito)) return { erro: `${pos} (${o.id}): gabarito deve ser A–E` };
  const tipo = o.tipo ? String(o.tipo) : undefined;
  if (tipo && !TIPOS_QUESTAO.some((t) => t.id === tipo)) return { erro: `${pos} (${o.id}): tipo "${tipo}" inválido (use lei_seca, caso ou conceito)` };
  const armadilha = o.armadilha ? String(o.armadilha) : undefined;
  if (armadilha && !ARMADILHAS.some((a) => a.id === armadilha)) {
    return { erro: `${pos} (${o.id}): armadilha "${armadilha}" inválida (use ${ARMADILHAS.map((a) => a.id).join(', ')})` };
  }
  const fundBruto = (o.fundamento_por_alternativa ?? {}) as Record<string, Partial<{ texto_legal: string; comentario: string }>>;
  const fundamento = Object.fromEntries(
    LETRAS.map((l) => [l, { texto_legal: fundBruto[l]?.texto_legal ?? '', comentario: fundBruto[l]?.comentario ?? '' }])
  ) as Questao['fundamento_por_alternativa'];
  const q: Questao = {
    id: String(o.id),
    bloco: (o.bloco as Questao['bloco']) ?? materiaPorId[materia].bloco,
    materia,
    topico: o.topico ? String(o.topico) : undefined,
    dispositivos: Array.isArray(o.dispositivos) ? o.dispositivos.map(String) : [],
    enunciado: String(o.enunciado),
    alternativas: Object.fromEntries(LETRAS.map((l) => [l, String(alternativas[l])])) as Questao['alternativas'],
    gabarito,
    explicacao_conceito: String(o.explicacao_conceito ?? ''),
    explicacao_raciocinio: String(o.explicacao_raciocinio ?? ''),
    fundamento_por_alternativa: fundamento,
    dificuldade: o.dificuldade as Questao['dificuldade'],
    origem: String(o.origem ?? 'autoral estilo VUNESP'),
    exemplo: Boolean(o.exemplo),
    ...(tipo ? { tipo: tipo as TipoQuestao } : {}),
    ...(armadilha ? { armadilha: armadilha as Armadilha } : {})
  };
  q.bloco = materiaPorId[materia].bloco; // o bloco sempre segue a matéria do edital
  return { q };
}

export function importarQuestoesTexto(texto: string, nomeArquivo = ''): ResultadoImportacao<Questao> {
  let brutos: unknown[];
  const t = texto.trim();
  if (nomeArquivo.toLowerCase().endsWith('.csv') || (!t.startsWith('[') && !t.startsWith('{'))) {
    brutos = lerCsv(texto).map(questaoDeCsv);
  } else {
    try {
      const j = JSON.parse(t);
      brutos = Array.isArray(j) ? j : Array.isArray(j?.questoes) ? j.questoes : [j];
    } catch (e) {
      return { itens: [], erros: [`JSON inválido: ${(e as Error).message}`] };
    }
  }
  const itens: Questao[] = [];
  const erros: string[] = [];
  brutos.forEach((b, i) => {
    const r = validarQuestao(b, i);
    if (r.q) itens.push(r.q);
    else if (r.erro) erros.push(r.erro);
  });
  return { itens, erros };
}

export function importarFlashcardsTexto(texto: string, nomeArquivo = ''): ResultadoImportacao<Partial<Flashcard>> {
  const t = texto.trim();
  let brutos: Record<string, unknown>[];
  if (nomeArquivo.toLowerCase().endsWith('.csv') || (!t.startsWith('[') && !t.startsWith('{'))) {
    brutos = lerCsv(texto);
  } else {
    try {
      const j = JSON.parse(t);
      brutos = Array.isArray(j) ? j : Array.isArray(j?.flashcards) ? j.flashcards : [j];
    } catch (e) {
      return { itens: [], erros: [`JSON inválido: ${(e as Error).message}`] };
    }
  }
  const itens: Partial<Flashcard>[] = [];
  const erros: string[] = [];
  brutos.forEach((b, i) => {
    if (!b?.frente || !b?.verso) erros.push(`Item ${i + 1}: precisa de "frente" e "verso"`);
    else itens.push({ frente: String(b.frente), verso: String(b.verso), materia: b.materia ? String(b.materia) : undefined, origem: 'manual' });
  });
  return { itens, erros };
}
