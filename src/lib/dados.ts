// Formato dos dados salvos no aparelho (IndexedDB) e no backup JSON, com a migração entre versões.
import { fasesPadrao, replanejar } from './cronograma';
import { DISTRIBUICAO_PADRAO } from './simulado';
import type {
  DiaPlano, Dispositivo, EstadoArtigo, FaseCronograma, Flashcard, Letra, Noticia, Questao, RedacaoDiscursiva,
  ResultadoSimulado, Tentativa
} from './types';

/**
 * Histórico de versões:
 * 1 – formato original.
 * 2 – Raio-X do Edital: fases do cronograma (plano regerado a partir de 05/12/2026 preservando dias feitos),
 *     checklist VUNESP, configuração dos simulados (distribuição do Bloco II e tempos) e da discursiva.
 */
export const VERSAO = 2;

export interface SimuladoEmAndamento {
  id: string; tipo: 'completo' | 'mini'; nome: string; questoes: string[];
  respostas: Record<string, Letra | undefined>; inicio: number; duracaoMaxSeg: number; atual: number;
  /** Simulado completo com discursiva: momento sugerido (s) para passar à discursiva. */
  marcoDiscursivaSeg?: number;
}

export interface ConfigSimulado {
  /** Questões do Bloco II por matéria do Raio-X (soma 40 por padrão). */
  distribuicao: Record<string, number>;
  /** Duração total da prova (objetiva + discursiva). */
  minutosTotal: number;
  /** Sugestão de divisão do tempo: o cronômetro avisa quando passar à discursiva. */
  minutosObjetiva: number;
  minutosDiscursiva: number;
}

export interface ConfigDiscursiva { linhas: number; valorPorQuestao: number; metaSemanal: number }

export interface Dados {
  versao: number;
  plano: DiaPlano[];
  fases: FaseCronograma[];
  artigos: Record<string, EstadoArtigo>;
  extras: Dispositivo[];
  questoesImportadas: Questao[];
  ocultarExemplos: boolean;
  tentativas: Record<string, Tentativa[]>;
  simulados: ResultadoSimulado[];
  simuladoAtual?: SimuladoEmAndamento;
  redacoes: RedacaoDiscursiva[];
  flashcards: Flashcard[];
  noticias: Noticia[];
  notasTopico: Record<string, string>;
  diasEstudados: string[];
  checklistVunesp: Record<string, boolean>;
  configSimulado: ConfigSimulado;
  configDiscursiva: ConfigDiscursiva;
}

export const CONFIG_SIMULADO_PADRAO: ConfigSimulado = { distribuicao: { ...DISTRIBUICAO_PADRAO }, minutosTotal: 300, minutosObjetiva: 200, minutosDiscursiva: 80 };
export const CONFIG_DISCURSIVA_PADRAO: ConfigDiscursiva = { linhas: 30, valorPorQuestao: 20, metaSemanal: 2 };

export function dadosIniciais(): Dados {
  return {
    versao: VERSAO, plano: [], fases: fasesPadrao(), artigos: {}, extras: [], questoesImportadas: [], ocultarExemplos: false,
    tentativas: {}, simulados: [], redacoes: [], flashcards: [], noticias: [], notasTopico: {}, diasEstudados: [],
    checklistVunesp: {}, configSimulado: { ...CONFIG_SIMULADO_PADRAO, distribuicao: { ...DISTRIBUICAO_PADRAO } },
    configDiscursiva: { ...CONFIG_DISCURSIVA_PADRAO }
  };
}

/**
 * Leva dados de qualquer versão anterior (IndexedDB ou backup) para a versão atual sem perder progresso.
 * Campos novos recebem o valor padrão; nada do que já existia é apagado.
 */
export function migrarDados(bruto: unknown, versao = 1): Dados {
  const d = (bruto && typeof bruto === 'object' ? bruto : {}) as Partial<Dados>;
  const ini = dadosIniciais();
  const out: Dados = {
    ...ini,
    ...d,
    fases: Array.isArray(d.fases) && d.fases.length ? d.fases : ini.fases,
    checklistVunesp: d.checklistVunesp ?? {},
    configSimulado: {
      ...ini.configSimulado, ...d.configSimulado,
      distribuicao: { ...ini.configSimulado.distribuicao, ...d.configSimulado?.distribuicao }
    },
    configDiscursiva: { ...ini.configDiscursiva, ...d.configDiscursiva },
    plano: Array.isArray(d.plano) ? d.plano : [],
    versao: VERSAO
  };
  if (versao < 2 && out.plano.length) {
    // Novo cronograma por fases a partir de 05/12/2026: dias feitos (e anotações) são preservados.
    out.plano = replanejar(out.plano, out.fases);
  }
  return out;
}
