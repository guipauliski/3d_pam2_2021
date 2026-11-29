// Tipos centrais da plataforma. Tudo o que é salvo no aparelho segue estes formatos.

export type BlocoId = 'I' | 'II' | 'III';
export type GrupoSimuladoId = 'PT' | 'ESP' | 'ATU' | 'MAT' | 'INF';
export type Letra = 'A' | 'B' | 'C' | 'D' | 'E';
export const LETRAS: Letra[] = ['A', 'B', 'C', 'D', 'E'];

// ---------- Edital (dados fixos, vêm de src/data/edital.json) ----------
export interface Bloco { id: BlocoId; nome: string; questoes: number; minimoAcertos: number; eliminatorio: boolean }
export interface GrupoSimulado { id: GrupoSimuladoId; nome: string; bloco: BlocoId; questoes: number; materias: string[] }
export interface Materia { id: string; bloco: BlocoId; nome: string; cor: string; pesoEstudo: number }
export interface Lei { id: string; materia: string; nome: string; sigla: string; fonte: { nome: string; url: string } }
export interface Topico { id: string; materia: string; nome: string; lei?: string; arts?: string[]; prioridade?: boolean }
export interface Concurso {
  nome: string; edital: string; banca: string; cargo: string; requisito: string; inscricoes: string;
  dataProva: string; periodoProva: string; gabarito: string; validade: string; circunscricao: string;
  legislacaoVigenteAte: string; inicioCronograma: string; fimCronograma: string; minutosPorDia: number;
}
export interface Edital {
  concurso: Concurso; blocos: Bloco[]; gruposSimulado: GrupoSimulado[];
  materias: Materia[]; leis: Lei[]; topicos: Topico[];
}

/** Um artigo (ou dispositivo) cobrado, gerado a partir das faixas do edital. */
export interface Dispositivo { id: string; lei: string; topico: string; ref: string; rotulo: string; extra?: boolean }

// ---------- Cronograma ----------
export type TipoDia = 'estudo' | 'revisao' | 'simulado' | 'reta_final' | 'vespera' | 'folga';
export type TipoSessao = 'teoria' | 'lei_seca' | 'revisao' | 'simulado' | 'discursiva' | 'flashcards' | 'questoes';
export interface Sessao {
  id: string; minutos: number; tipo: TipoSessao; titulo: string; descricao: string;
  materia?: string; topico?: string; videoUrl?: string; feita?: boolean;
}
export interface DiaPlano {
  data: string; // AAAA-MM-DD
  tipo: TipoDia; titulo: string; sessoes: Sessao[];
  feito: boolean; anotacoes: string;
}

// ---------- Lei seca ----------
export type StatusArtigo = 'nao_lido' | 'lido' | 'revisado' | 'dominado';
export interface EstadoArtigo { status: StatusArtigo; texto?: string; atualizadoEm?: string }

// ---------- Questões ----------
export interface FundamentoAlternativa { texto_legal: string; comentario: string }
export interface Questao {
  id: string; bloco: BlocoId; materia: string; topico?: string; dispositivos?: string[];
  enunciado: string; alternativas: Record<Letra, string>; gabarito: Letra;
  explicacao_conceito: string; explicacao_raciocinio: string;
  fundamento_por_alternativa: Record<Letra, FundamentoAlternativa>;
  dificuldade?: 'facil' | 'media' | 'dificil';
  origem: string; // "autoral estilo VUNESP" | "VUNESP real – ano/órgão" | "exemplo – conferir com a lei seca"
  exemplo?: boolean;
}
export interface Tentativa { data: string; marcada: Letra; correta: boolean }

// ---------- Simulados ----------
export interface ResultadoGrupo { grupo: GrupoSimuladoId; total: number; acertos: number }
export interface ResultadoSimulado {
  id: string; data: string; tipo: 'completo' | 'mini'; nome: string;
  questoes: string[]; respostas: Record<string, Letra | undefined>;
  porGrupo: ResultadoGrupo[]; total: number; acertos: number; nota: number;
  habilitado: boolean; motivos: string[]; duracaoSeg: number;
}

// ---------- Discursiva ----------
export interface TemaDiscursiva { id: string; titulo: string; enunciado: string; dispositivos: string[]; dicas: string[] }
export interface RedacaoDiscursiva {
  id: string; tema: string; data: string; texto: string;
  checklist: Record<string, number>; // critério -> 0..5
  nota: number; duracaoSeg: number;
}

// ---------- Flashcards ----------
export interface Flashcard {
  id: string; frente: string; verso: string; origem: 'artigo' | 'questao' | 'noticia' | 'manual';
  ref?: string; materia?: string;
  ef: number; intervalo: number; repeticoes: number; proxima: string; criadoEm: string;
}

// ---------- Atualidades ----------
export interface Noticia { id: string; data: string; tema: string; resumo: string; fonte: string; tags: string[] }
