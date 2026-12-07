// Checklist de revisão no estilo VUNESP (marcações salvas no aparelho).
import { dispositivosDoTopico, todosDispositivos, topicoPorId } from './edital';
import { FAIXAS, anosPorDispositivo, faixaDoDispositivo, nomeCurto, totalFaixa } from './incidencia';

/** arts: dispositivos cujo texto aparece no próprio checklist · faixa: id da faixa do Raio-X (mostra os artigos dela). */
export interface ItemChecklist { id: string; texto: string; detalhe?: string; link?: string; arts?: string[]; faixa?: string; nota?: string }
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
      id: `faixa:${f.id}`, texto: nomeCurto(f), faixa: f.id,
      detalhe: `${f.nome.match(/\((.*)\)/)?.[1] ?? ''}${totalFaixa(f) ? ` · caiu ${totalFaixa(f)}x em 2023/2024` : ''}`.replace(/^ · /, ''),
      link: linkTopico(f.topicos[0])
    }))
  },
  {
    id: 'vizinhos', titulo: 'Pares de institutos vizinhos',
    descricao: 'A banca troca um instituto pelo outro na alternativa. Saiba a diferença de requisito, efeito e prazo.',
    itens: [
      { id: 'par:fraude', texto: 'Fraude contra credores × fraude à execução', link: linkTopico('cc-05'), arts: ['cc:158', 'cc:159'],
        nota: 'O Anexo VIII traz do CC só os arts. 158 e 159; a fraude à execução (CPC, art. 792) não está no edital.' },
      { id: 'par:tutela', texto: 'Tutela × curatela', link: linkTopico('cc-08'), arts: ['cc:1728', 'cc:1767', 'cc:1775', 'cc:1776', 'cc:1777', 'cc:1778'] },
      { id: 'par:posse', texto: 'Posse direta × posse indireta', link: linkTopico('cc-09'), arts: ['cc:1196', 'cc:1197'] },
      { id: 'par:preposto', texto: 'Preposto × gerente', link: linkTopico('cc-08'), arts: ['cc:1169', 'cc:1170', 'cc:1171', 'cc:1172', 'cc:1173'] },
      { id: 'par:perdao', texto: 'Perdão judicial × outras causas de extinção da punibilidade', link: linkTopico('cp-02'), arts: ['cp:107', 'cp:120'] }
    ]
  },
  {
    id: 'q71', titulo: 'Temas fixos das Q71–Q73',
    descricao: 'Legislação Especial fecha o bloco e repetiu os mesmos temas em 2023 e 2024.',
    itens: [
      { id: 'fixo:lef', texto: 'LEF – Lei 6.830/1980 (atos do oficial: arts. 7º a 12)', link: linkTopico('le-01'), arts: ['lef:7', 'lef:8', 'lef:11'],
        nota: 'Dos arts. 7º a 12, o Anexo VIII lista o 7º, o 8º e o 11.' },
      { id: 'fixo:cnj354', texto: 'Res. CNJ 354/2020, art. 8º', link: linkTopico('le-02'), arts: ['cnj354:8'] },
      { id: 'fixo:taxa', texto: 'Taxa judiciária – diferimento (Lei 11.608/2003)', link: linkTopico('le-03'), arts: ['l11608:Lei_inteira'] }
    ]
  },
  {
    id: 'nscgj', titulo: 'NSCGJ sobre mandados',
    itens: [
      // Artigos achados no próprio texto das NSCGJ (busca por "prazo… mandado", "arromba", "carga", "aditamento").
      { id: 'ns:prazos', texto: 'Prazos de cumprimento e devolução de mandados', link: '/lei-seca/nscgj',
        arts: ['nscgj:310', 'nscgj:995', 'nscgj:997', 'nscgj:999', 'nscgj:1000', 'nscgj:1001', 'nscgj:1002', 'nscgj:1005', 'nscgj:1006', 'nscgj:1011', 'nscgj:1012', 'nscgj:1014', 'nscgj:1015', 'nscgj:1017', 'nscgj:1021', 'nscgj:1022', 'nscgj:1023', 'nscgj:1025', 'nscgj:1033', 'nscgj:1034', 'nscgj:1036', 'nscgj:1043', 'nscgj:1047'] },
      { id: 'ns:arrombamento', texto: 'Arrombamento e reforço policial', link: '/lei-seca/nscgj', arts: ['nscgj:196_inciso_XX', 'nscgj:1024'] },
      { id: 'ns:carga', texto: 'Carga de mandados (carga única)', link: '/lei-seca/nscgj', arts: ['nscgj:310', 'nscgj:1004', 'nscgj:1009', 'nscgj:1018', 'nscgj:1019', 'nscgj:1023'] },
      { id: 'ns:aditamento', texto: 'Aditamento de mandado', link: '/lei-seca/nscgj', arts: ['nscgj:315', 'nscgj:1016', 'nscgj:1027', 'nscgj:1033'] }
    ]
  },
  {
    id: 'estatuto', titulo: 'Estatuto dos Servidores de SP (campeão: 11 questões)',
    itens: ([
      ['Conceito de funcionário e cargo', ['3', '4']], ['Posse', ['46', '47']], ['Exercício', ['57', '78']],
      ['Férias', ['176']], ['Deveres e proibições', ['241', '242', '243']]
    ] as const).map(([t, arts], i) => ({
      id: `est:${i}`, texto: t, link: linkTopico(i === 4 ? 'adm-03' : 'adm-01'), arts: arts.map((a) => `l10261:${a}`)
    }))
  },
  {
    id: 'epd', titulo: 'Estatuto da Pessoa com Deficiência (os 27 artigos do edital)',
    descricao: 'Caiu 2 vezes por ano em Atualidades.',
    itens: [
      { id: 'epd:1-13', texto: 'Arts. 1º a 13 – disposições gerais e igualdade', link: linkTopico('epd-01'), arts: dispositivosDoTopico(topicoPorId['epd-01']).map((d) => d.id) },
      { id: 'epd:34-38', texto: 'Arts. 34 a 38 – direito ao trabalho', link: linkTopico('epd-02'), arts: dispositivosDoTopico(topicoPorId['epd-02']).map((d) => d.id) },
      { id: 'epd:79-87', texto: 'Arts. 79 a 87 – acesso à justiça', link: linkTopico('epd-03'), arts: dispositivosDoTopico(topicoPorId['epd-03']).map((d) => d.id) }
    ]
  },
  {
    id: 'taxa', titulo: 'Lei 11.608/2003 inteira',
    itens: [{ id: 'l11608', texto: 'Leitura completa da lei da taxa judiciária', link: linkTopico('le-03'), arts: ['l11608:Lei_inteira'] }]
  }
];

export const TOTAL_ITENS_CHECKLIST = CHECKLIST_VUNESP.reduce((s, g) => s + g.itens.length, 0);

export function progressoChecklist(marcados: Record<string, boolean>) {
  const feitos = CHECKLIST_VUNESP.flatMap((g) => g.itens).filter((i) => marcados[i.id]).length;
  return { feitos, total: TOTAL_ITENS_CHECKLIST };
}

/** Artigos de uma faixa do Raio-X: os que já caíram primeiro, depois os demais, em ordem. */
export function artigosDaFaixa(faixa: string): { cairam: string[]; outros: string[] } {
  const ids = [...new Set(todosDispositivos.filter((d) => faixaDoDispositivo(d.id)?.id === faixa).map((d) => d.id))];
  return { cairam: ids.filter((id) => anosPorDispositivo.has(id)), outros: ids.filter((id) => !anosPorDispositivo.has(id)) };
}
