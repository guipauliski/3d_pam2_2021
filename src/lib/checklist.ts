// Checklist de revisão no estilo VUNESP (marcações salvas no aparelho).
import { topicoPorId } from './edital';
import { FAIXAS, nomeCurto, totalFaixa } from './incidencia';

export interface ItemChecklist { id: string; texto: string; detalhe?: string; link?: string }
export interface GrupoChecklist { id: string; titulo: string; descricao?: string; itens: ItemChecklist[] }

function linkTopico(topico?: string) {
  const t = topico ? topicoPorId[topico] : undefined;
  return t?.lei ? `/lei-seca/${t.lei}?topico=${t.id}` : undefined;
}

export const CHECKLIST_VUNESP: GrupoChecklist[] = [
  {
    id: 'numeros', titulo: 'Prazos, frações, idades e listas fechadas',
    descricao: 'Em cada faixa do Anexo VIII, anote e revise todo número e toda lista taxativa: é onde a VUNESP troca um detalhe.',
    itens: FAIXAS.map((f) => ({
      id: `faixa:${f.id}`, texto: nomeCurto(f),
      detalhe: `${f.nome.match(/\((.*)\)/)?.[1] ?? ''}${totalFaixa(f) ? ` · caiu ${totalFaixa(f)}x em 2023/2024` : ''}`.replace(/^ · /, ''),
      link: linkTopico(f.topicos[0])
    }))
  },
  {
    id: 'vizinhos', titulo: 'Pares de institutos vizinhos',
    descricao: 'A banca troca um instituto pelo outro na alternativa. Saiba a diferença de requisito, efeito e prazo.',
    itens: [
      { id: 'par:fraude', texto: 'Fraude contra credores × fraude à execução', link: linkTopico('cc-05') },
      { id: 'par:tutela', texto: 'Tutela × curatela', link: linkTopico('cc-08') },
      { id: 'par:posse', texto: 'Posse direta × posse indireta', link: linkTopico('cc-09') },
      { id: 'par:preposto', texto: 'Preposto × gerente', link: linkTopico('cc-08') },
      { id: 'par:perdao', texto: 'Perdão judicial × outras causas de extinção da punibilidade', link: linkTopico('cp-02') }
    ]
  },
  {
    id: 'q71', titulo: 'Temas fixos das Q71–Q73',
    descricao: 'Legislação Especial fecha o bloco e repetiu os mesmos temas em 2023 e 2024.',
    itens: [
      { id: 'fixo:lef', texto: 'LEF – Lei 6.830/1980 (atos do oficial: arts. 7º a 12)', link: linkTopico('le-01') },
      { id: 'fixo:cnj354', texto: 'Res. CNJ 354/2020, art. 8º', link: linkTopico('le-02') },
      { id: 'fixo:taxa', texto: 'Taxa judiciária – diferimento (Lei 11.608/2003)', link: linkTopico('le-03') }
    ]
  },
  {
    id: 'nscgj', titulo: 'NSCGJ sobre mandados',
    itens: [
      { id: 'ns:prazos', texto: 'Prazos de cumprimento e devolução de mandados', link: '/lei-seca/nscgj' },
      { id: 'ns:arrombamento', texto: 'Arrombamento e reforço policial', link: '/lei-seca/nscgj' },
      { id: 'ns:carga', texto: 'Carga de mandados (carga única)', link: '/lei-seca/nscgj' },
      { id: 'ns:aditamento', texto: 'Aditamento de mandado', link: '/lei-seca/nscgj' }
    ]
  },
  {
    id: 'estatuto', titulo: 'Estatuto dos Servidores de SP (campeão: 11 questões)',
    itens: ['Conceito de funcionário e cargo', 'Posse', 'Exercício', 'Férias', 'Deveres e proibições'].map((t, i) => ({
      id: `est:${i}`, texto: t, link: linkTopico(i === 4 ? 'adm-03' : 'adm-01')
    }))
  },
  {
    id: 'epd', titulo: 'Estatuto da Pessoa com Deficiência (os 27 artigos do edital)',
    descricao: 'Caiu 2 vezes por ano em Atualidades.',
    itens: [
      { id: 'epd:1-13', texto: 'Arts. 1º a 13 – disposições gerais e igualdade', link: linkTopico('epd-01') },
      { id: 'epd:34-38', texto: 'Arts. 34 a 38 – direito ao trabalho', link: linkTopico('epd-02') },
      { id: 'epd:79-87', texto: 'Arts. 79 a 87 – acesso à justiça', link: linkTopico('epd-03') }
    ]
  },
  {
    id: 'taxa', titulo: 'Lei 11.608/2003 inteira',
    itens: [{ id: 'l11608', texto: 'Leitura completa da lei da taxa judiciária', link: linkTopico('le-03') }]
  }
];

export const TOTAL_ITENS_CHECKLIST = CHECKLIST_VUNESP.reduce((s, g) => s + g.itens.length, 0);

export function progressoChecklist(marcados: Record<string, boolean>) {
  const feitos = CHECKLIST_VUNESP.flatMap((g) => g.itens).filter((i) => marcados[i.id]).length;
  return { feitos, total: TOTAL_ITENS_CHECKLIST };
}
