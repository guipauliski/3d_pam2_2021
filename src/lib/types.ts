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
  minhaCJ: { nome: string; situacao: string; barreiraDiscursiva: number; resumo: string };
}
export interface Edital {
  concurso: Concurso; blocos: Bloco[]; gruposSimulado: GrupoSimulado[];
  materias: Materia[]; leis: Lei[]; topicos: Topico[];
  incidenciaMaterias: IncidenciaMateria[]; faixasBlocoII: FaixaIncidencia[]; fonteIncidencia: string;
  fasesCronograma: FaseCronograma[];
}

// ---------- Incidência (Raio-X do Edital) ----------
export type AnoProva = '2023' | '2024';
/** Matéria como o Raio-X agrupa o Bloco II (Legislação Especial inclui as NSCGJ). */
export interface IncidenciaMateria {
  id: string; nome: string; materias: string[]; '2023': number; '2024': number; projecao2026: number;
}
export interface DispositivoCobrado { id: string; anos: AnoProva[] }
export interface Incidencia {
  '2023': number; '2024': number; dispositivosCobrados: DispositivoCobrado[]; observacao?: string;
}
/** Faixa de artigos do Anexo VIII com a incidência nas provas de 2023 e 2024. */
export interface FaixaIncidencia {
  id: string; materia: string; nome: string;
  intervalos: string[]; // "cp:1-12", "cpp:156", "l11608:*"
  topicos: string[]; incidencia: Incidencia;
}
export type IdFase = 'nucleo' | 'blocoII' | 'simulados' | 'discursiva';
export interface FaseCronograma { id: IdFase; nome: string; inicio: string; fim: string }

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
  fase?: IdFase; // fase do cronograma (dias gerados antes da versão 2 não têm)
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
  tipo?: TipoQuestao; // perfil da prova: 57% lei seca, 41% caso, 3% conceito
  armadilha?: Armadilha;
}
export type TipoQuestao = 'lei_seca' | 'caso' | 'conceito';
export type Armadilha = 'prazo' | 'fracao' | 'idade' | 'lista_fechada' | 'instituto_vizinho' | 'troca_titular' | 'outra';
export const TIPOS_QUESTAO: { id: TipoQuestao; rotulo: string }[] = [
  { id: 'lei_seca', rotulo: 'Lei seca' }, { id: 'caso', rotulo: 'Caso prático' }, { id: 'conceito', rotulo: 'Conceito' }
];
export const ARMADILHAS: { id: Armadilha; rotulo: string }[] = [
  { id: 'prazo', rotulo: 'Prazo' }, { id: 'fracao', rotulo: 'Fração' }, { id: 'idade', rotulo: 'Idade' },
  { id: 'lista_fechada', rotulo: 'Lista fechada' }, { id: 'instituto_vizinho', rotulo: 'Instituto vizinho' },
  { id: 'troca_titular', rotulo: 'Troca de titular' }, { id: 'outra', rotulo: 'Outra' }
];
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
export interface TemaDiscursiva { id: string; titulo: string; enunciado: string; dispositivos: string[]; dicas: string[]; prioritario?: boolean }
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
export interface Noticia { id: string; data: string; tema: string; resumo: string; fonte: string; veiculo?: string; tags: string[] }
