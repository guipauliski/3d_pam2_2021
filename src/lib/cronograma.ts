// Geração automática do cronograma diário (2 h/dia) e remanejamento de dias.
//
// Regras:
// - Segunda a sábado: dia de estudo com 3 sessões de 40 min
//     S1 teoria/videoaula do Bloco II · S2 lei seca + questões do mesmo tópico · S3 Português ou Bloco III
// - Domingo: revisão semanal.
// - Sábado das semanas pares (a cada 15 dias): simulado completo no lugar do estudo.
// - Últimos 14 dias: só revisão e simulados (reta final). Véspera: revisão leve.
// - Bloco II: rodízio ponderado (pesoEstudo) entre as matérias; CPC, CPP e NSCGJ aparecem com mais frequência.
//   Quando todos os tópicos foram vistos, começa a 2ª passada só pelos tópicos prioritários.
import { diaDaSemana, diferencaDias, somarDias } from './datas';
import { materiaPorId, resumoArtigos } from './edital';
import type { DiaPlano, Edital, Sessao, Topico } from './types';

export interface OpcoesCronograma { inicio?: string; fim?: string; diasRetaFinal?: number }

interface ItemFila { topico: Topico; passada: number }

/**
 * Rodízio ponderado "suave": a cada chamada escolhe a matéria com maior crédito acumulado.
 * Garante que todos os tópicos saiam na 1ª passada antes de qualquer repetição.
 */
export function criarRodizio(topicos: Topico[], pesos: Record<string, number>) {
  const porMateria = new Map<string, Topico[]>();
  for (const t of topicos) {
    if (!porMateria.has(t.materia)) porMateria.set(t.materia, []);
    porMateria.get(t.materia)!.push(t);
  }
  let passada = 1;
  let filas = new Map<string, Topico[]>();
  const credito = new Map<string, number>();
  const reiniciar = () => {
    filas = new Map();
    for (const [m, ts] of porMateria) {
      // Da 2ª passada em diante, só os tópicos prioritários (se a matéria tiver algum).
      const prioritarios = ts.filter((t) => t.prioridade);
      const ordem = passada === 1 || prioritarios.length === 0 ? ts : prioritarios;
      filas.set(m, [...ordem]);
      credito.set(m, 0);
    }
  };
  reiniciar();

  return function proximo(): ItemFila | undefined {
    if (porMateria.size === 0) return undefined;
    let ativas = [...filas.entries()].filter(([, f]) => f.length > 0);
    if (ativas.length === 0) {
      passada++;
      reiniciar();
      ativas = [...filas.entries()];
    }
    const total = ativas.reduce((s, [m]) => s + (pesos[m] ?? 1), 0);
    let melhor = ativas[0][0];
    for (const [m] of ativas) {
      credito.set(m, (credito.get(m) ?? 0) + (pesos[m] ?? 1));
      if ((credito.get(m) ?? 0) > (credito.get(melhor) ?? 0)) melhor = m;
    }
    credito.set(melhor, (credito.get(melhor) ?? 0) - total);
    const topico = filas.get(melhor)!.shift()!;
    return { topico, passada };
  };
}

function nomeMat(id: string) {
  return materiaPorId[id]?.nome ?? id;
}

function sessaoBlocoII(data: string, item: ItemFila): Sessao[] {
  const { topico: t, passada } = item;
  const artigos = resumoArtigos(t);
  const revisao = passada > 1;
  return [
    {
      id: `${data}-s1`, minutos: 40, tipo: 'teoria', materia: t.materia, topico: t.id,
      titulo: `${revisao ? 'Revisão aprofundada' : 'Teoria / videoaula'} – ${nomeMat(t.materia)}`,
      descricao: revisao
        ? `${passada}ª passada: ${t.nome}. Reveja o resumo, refaça as questões erradas deste tópico e aprofunde os pontos fracos.`
        : `${t.nome}. Assista a uma videoaula de até 40 min (cole o link abaixo) ou estude pela aula do Gran.`
    },
    {
      id: `${data}-s2`, minutos: 40, tipo: 'lei_seca', materia: t.materia, topico: t.id,
      titulo: `Lei seca + questões – ${artigos || t.nome}`,
      descricao: `~25 min lendo ${artigos || 'os dispositivos do tópico'} no texto oficial (aba Lei seca) e ~15 min de questões do tópico.`
    }
  ];
}

function sessaoComplementar(data: string, t: Topico, passada: number): Sessao {
  const artigos = resumoArtigos(t);
  return {
    id: `${data}-s3`, minutos: 40, tipo: 'teoria', materia: t.materia, topico: t.id,
    titulo: `${nomeMat(t.materia)}${passada > 1 ? ' (revisão)' : ''}`,
    descricao: `${t.nome}${artigos ? ` (${artigos})` : ''}. Videoaula de até 40 min + exercícios.`
  };
}

export function gerarCronograma(e: Edital, opcoes: OpcoesCronograma = {}): DiaPlano[] {
  const inicio = opcoes.inicio ?? e.concurso.inicioCronograma;
  const fim = opcoes.fim ?? e.concurso.fimCronograma;
  const diasRetaFinal = opcoes.diasRetaFinal ?? 14;
  const totalDias = diferencaDias(inicio, fim) + 1;
  const inicioReta = somarDias(fim, -(diasRetaFinal - 1));

  const pesos = Object.fromEntries(e.materias.map((m) => [m.id, m.pesoEstudo]));
  const blocoII = e.topicos.filter((t) => materiaPorId[t.materia]?.bloco === 'II');
  const proximoII = criarRodizio(blocoII, pesos);

  // Português segue a ordem do edital; o Bloco III usa rodízio ponderado entre suas matérias.
  const pt = e.topicos.filter((t) => t.materia === 'portugues');
  let iPt = 0;
  const proximoIII = criarRodizio(e.topicos.filter((t) => materiaPorId[t.materia]?.bloco === 'III'), pesos);
  const padraoS3 = ['PT', 'III', 'PT', 'PT', 'III']; // Português 3x, Bloco III 2x a cada 5 dias de estudo
  let nEstudo = 0;

  const plano: DiaPlano[] = [];
  let topicosDaSemana: string[] = [];

  for (let i = 0; i < totalDias; i++) {
    const data = somarDias(inicio, i);
    const semana = Math.floor(i / 7);
    const dow = diaDaSemana(data);
    const base = { data, feito: false, anotacoes: '' };

    // ---------- Reta final ----------
    if (data >= inicioReta) {
      plano.push(diaRetaFinal(data, diferencaDias(inicioReta, data), diasRetaFinal, e));
      continue;
    }

    // ---------- Revisão semanal (domingo) ----------
    if (dow === 0) {
      const terceira: Sessao = semana % 2 === 0
        ? { id: `${data}-s3`, minutos: 40, tipo: 'discursiva', titulo: 'Treino de discursiva', descricao: 'Escreva uma resposta na aba Discursiva (cronometrado) e faça a autoavaliação.' }
        : { id: `${data}-s3`, minutos: 40, tipo: 'questoes', titulo: 'Minissimulado – Bloco II', descricao: 'Faça um minissimulado de Conhecimentos Específicos na aba Simulados.' };
      plano.push({
        ...base, tipo: 'revisao', titulo: 'Revisão semanal',
        sessoes: [
          { id: `${data}-s1`, minutos: 40, tipo: 'flashcards', titulo: 'Flashcards + caderno de erros', descricao: 'Revise os cartões vencidos e refaça as questões que você errou na semana.' },
          { id: `${data}-s2`, minutos: 40, tipo: 'lei_seca', titulo: 'Releitura da lei seca da semana', descricao: topicosDaSemana.length ? `Releia: ${topicosDaSemana.join(' · ')}.` : 'Releia os artigos estudados na semana.' },
          terceira
        ]
      });
      topicosDaSemana = [];
      continue;
    }

    // ---------- Simulado quinzenal (sábado das semanas ímpares a partir da 2ª) ----------
    if (dow === 6 && semana % 2 === 1) {
      plano.push({
        ...base, tipo: 'simulado', titulo: 'Simulado completo',
        sessoes: [{
          id: `${data}-s1`, minutos: 300, tipo: 'simulado', titulo: 'Simulado completo – 70 questões (5 h)',
          descricao: 'Condições de prova: ~3h30 objetiva + ~1h30 discursiva. Se não tiver 5 h hoje, faça a objetiva e deixe a discursiva para amanhã.'
        }]
      });
      continue;
    }

    // ---------- Dia de estudo ----------
    const item = proximoII()!;
    const s3Tipo = padraoS3[nEstudo % padraoS3.length];
    nEstudo++;
    let s3: Sessao;
    if (s3Tipo === 'PT') {
      const passadaPt = Math.floor(iPt / pt.length) + 1;
      s3 = sessaoComplementar(data, pt[iPt % pt.length], passadaPt);
      iPt++;
    } else {
      const it3 = proximoIII()!;
      s3 = sessaoComplementar(data, it3.topico, it3.passada);
    }
    topicosDaSemana.push(resumoArtigos(item.topico) || item.topico.nome);
    plano.push({
      ...base, tipo: 'estudo',
      titulo: `${nomeMat(item.topico.materia)}: ${item.topico.nome}`,
      sessoes: [...sessaoBlocoII(data, item), s3]
    });
  }
  return plano;
}

const FOCO_RETA_FINAL = [
  'processo_civil', 'nscgj', 'processo_penal', 'portugues', 'penal', 'civil',
  'constitucional', 'administrativo', 'leg_especial', 'processo_civil', 'nscgj', 'bloco3'
];

function diaRetaFinal(data: string, k: number, total: number, e: Edital): DiaPlano {
  const base = { data, feito: false, anotacoes: '' };
  if (k === total - 1) {
    return {
      ...base, tipo: 'vespera', titulo: 'Véspera da prova',
      sessoes: [
        { id: `${data}-s1`, minutos: 60, tipo: 'revisao', titulo: 'Revisão leve', descricao: 'Releia suas anotações e os pontos-chave do Cap. VII das NSCGJ. Nada de conteúdo novo.' },
        { id: `${data}-s2`, minutos: 20, tipo: 'revisao', titulo: 'Logística da prova', descricao: 'Separe documento com foto, caneta preta ou azul-escura (corpo transparente), confira o local e o horário. Durma bem.' }
      ]
    };
  }
  if (k % 7 === 0) {
    return {
      ...base, tipo: 'simulado', titulo: 'Simulado completo (domingo, como no dia da prova)',
      sessoes: [{ id: `${data}-s1`, minutos: 300, tipo: 'simulado', titulo: 'Simulado completo – 70 questões + discursiva (5 h)', descricao: 'Comece à tarde, no mesmo horário da prova (período vespertino). Reserve ~1h30 para a discursiva.' }]
    };
  }
  const idx = k - Math.floor(k / 7) - 1; // conta só os dias de revisão
  const foco = FOCO_RETA_FINAL[idx % FOCO_RETA_FINAL.length];
  const nomeFoco = foco === 'bloco3' ? 'Conhecimentos Gerais (Bloco III)' : nomeMat(foco);
  const prioritarios = e.topicos
    .filter((t) => (foco === 'bloco3' ? materiaPorId[t.materia]?.bloco === 'III' : t.materia === foco))
    .filter((t, _, arr) => t.prioridade || arr.every((x) => !x.prioridade))
    .slice(0, 6)
    .map((t) => resumoArtigos(t) || t.nome);
  const diaSemana = diaDaSemana(data);
  const s3: Sessao = diaSemana === 3
    ? { id: `${data}-s3`, minutos: 40, tipo: 'discursiva', titulo: 'Treino de discursiva', descricao: 'Uma resposta cronometrada + autoavaliação.' }
    : { id: `${data}-s3`, minutos: 40, tipo: 'flashcards', titulo: 'Flashcards + caderno de erros', descricao: 'Cartões vencidos e questões erradas.' };
  return {
    ...base, tipo: 'reta_final', titulo: `Reta final – ${nomeFoco}`,
    sessoes: [
      { id: `${data}-s1`, minutos: 40, tipo: 'revisao', materia: foco === 'bloco3' ? undefined : foco, titulo: `Revisão: ${nomeFoco}`, descricao: `Pontos prioritários: ${prioritarios.join(' · ')}.` },
      { id: `${data}-s2`, minutos: 40, tipo: 'questoes', materia: foco === 'bloco3' ? undefined : foco, titulo: `Minissimulado – ${nomeFoco}`, descricao: 'Questões do tema do dia + leitura dos fundamentos das que errar.' },
      s3
    ]
  };
}

export interface ResultadoAdiamento { plano: DiaPlano[]; descartado?: string }

/**
 * Adia um dia de estudo: o conteúdo dele e de todos os dias de estudo seguintes (não concluídos)
 * anda uma posição para frente. Revisões, simulados e a reta final ficam onde estão.
 * O conteúdo do último dia de estudo antes da reta final é descartado (normalmente é 2ª passada).
 */
export function adiarDia(plano: DiaPlano[], data: string): ResultadoAdiamento {
  const novo = plano.map((d) => ({ ...d, sessoes: [...d.sessoes] }));
  const i = novo.findIndex((d) => d.data === data);
  if (i < 0 || novo[i].tipo !== 'estudo' || novo[i].feito) return { plano };
  const idx = novo.map((_, j) => j).filter((j) => j >= i && novo[j].tipo === 'estudo' && !novo[j].feito);
  const ultimo = novo[idx[idx.length - 1]];
  const descartado = idx.length > 1 ? ultimo.titulo : undefined;
  for (let k = idx.length - 1; k > 0; k--) {
    const destino = novo[idx[k]];
    const origem = novo[idx[k - 1]];
    destino.titulo = origem.titulo;
    destino.sessoes = origem.sessoes.map((s, n) => ({ ...s, id: `${destino.data}-s${n + 1}` }));
  }
  novo[i] = {
    ...novo[i], tipo: 'folga', titulo: 'Dia adiado (folga / reposição)',
    sessoes: [{ id: `${data}-s1`, minutos: 0, tipo: 'revisao', titulo: 'Sem conteúdo programado', descricao: 'O conteúdo deste dia foi empurrado para o próximo dia de estudo. Se sobrar tempo, revise flashcards.' }]
  };
  return { plano: novo, descartado };
}

/** IDs dos tópicos cobertos (sessões concluídas). */
export function topicosCobertos(plano: DiaPlano[]): Set<string> {
  const s = new Set<string>();
  for (const d of plano) for (const ses of d.sessoes) if ((d.feito || ses.feita) && ses.topico) s.add(ses.topico);
  return s;
}
