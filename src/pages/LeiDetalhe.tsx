import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { GerarQuestoesIA } from '../components/GerarQuestoesIA';
import { TutorExpansivel } from '../components/TutorIA';
import { Botao, Cartao, Selo, Titulo, campo, cx } from '../components/ui';
import { dispositivosDoTopico, edital, leiPorId, resumoArtigos, topicoPorId } from '../lib/edital';
import type { Dispositivo, StatusArtigo } from '../lib/types';
import { useStore } from '../store/store';

const STATUS: { id: StatusArtigo; rotulo: string; cls: string }[] = [
  { id: 'nao_lido', rotulo: 'Não lido', cls: 'bg-slate-600 text-white' },
  { id: 'lido', rotulo: 'Lido', cls: 'bg-blue-700 text-white' },
  { id: 'revisado', rotulo: 'Revisado', cls: 'bg-violet-700 text-white' },
  { id: 'dominado', rotulo: 'Dominado', cls: 'bg-emerald-600 text-white' }
];

export default function LeiDetalhe() {
  const { lei: leiId = '' } = useParams();
  const [params] = useSearchParams();
  const lei = leiPorId[leiId];
  const extras = useStore((s) => s.extras);
  const artigos = useStore((s) => s.artigos);
  const [filtro, setFiltro] = useState<StatusArtigo | 'todos'>('todos');
  const alvo = params.get('topico');
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(alvo ? [alvo] : []));
  const alternar = (id: string) => setAbertos((a) => { const n = new Set(a); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  useEffect(() => {
    if (alvo) document.getElementById(alvo)?.scrollIntoView({ block: 'start' });
  }, [alvo]);

  if (!lei) return <Titulo voltar="/lei-seca">Lei não encontrada</Titulo>;
  const topicos = edital.topicos.filter((t) => t.lei === lei.id);

  return (
    <div className="space-y-4">
      <Titulo voltar="/lei-seca" sub={`Fonte oficial: ${lei.fonte.nome}`}>{lei.nome}</Titulo>

      <Cartao>
        <a href={lei.fonte.url} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-blue-800 px-4 text-sm font-medium text-white">
          Abrir texto oficial ({lei.fonte.nome}) ↗
        </a>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
          Dica: na página oficial, use "Localizar na página" do navegador e procure, por exemplo, "Art. 252". Copie o artigo inteiro (com parágrafos e incisos) e cole no campo do artigo aqui. A plataforma não traz texto de lei pronto, para você estudar sempre pela fonte oficial e atualizada.
        </p>
      </Cartao>

      <div className="flex gap-1 overflow-x-auto">
        {[{ id: 'todos', rotulo: 'Todos' } as const, ...STATUS].map((s) => (
          <button key={s.id} onClick={() => setFiltro(s.id)}
            className={cx('min-h-[36px] whitespace-nowrap rounded-full px-3 text-sm', filtro === s.id ? 'bg-blue-800 text-white' : 'bg-slate-200 dark:bg-slate-800')}>
            {s.rotulo}
          </button>
        ))}
      </div>

      {topicos.map((t) => {
        const ds = [...dispositivosDoTopico(t), ...extras.filter((e) => e.topico === t.id)];
        const visiveis = ds.filter((d) => filtro === 'todos' || (artigos[d.id]?.status ?? 'nao_lido') === filtro);
        const lidos = ds.filter((d) => (artigos[d.id]?.status ?? 'nao_lido') !== 'nao_lido').length;
        const aberto = abertos.has(t.id) || topicos.length === 1;
        return (
          <section key={t.id} id={t.id} className="scroll-mt-4">
            <Cartao>
              <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => alternar(t.id)} aria-expanded={aberto}>
                <span>
                  <span className="block font-semibold leading-snug">{t.nome} {t.prioridade && <Selo tom="amarelo">prioridade</Selo>}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{resumoArtigos(t)} · {lidos}/{ds.length} lidos</span>
                </span>
                <span className="text-slate-400">{aberto ? '▲' : '▼'}</span>
              </button>
              {aberto && (<div className="mt-3">
              {visiveis.length ? (
                <ul className="space-y-2">
                  {visiveis.map((d) => <ArtigoItem key={d.id} d={d} sigla={lei.sigla} materia={lei.materia} abertoInicial={alvo === t.id && ds.length <= 3} />)}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Nenhum artigo com esse status.</p>
              )}
              <RodapeTopico topico={t.id} lei={lei.id} />
              </div>)}
            </Cartao>
          </section>
        );
      })}
    </div>
  );
}

function ArtigoItem({ d, sigla, materia, abertoInicial }: { d: Dispositivo; sigla: string; materia: string; abertoInicial: boolean }) {
  const estado = useStore((s) => s.artigos[d.id]);
  const definirStatus = useStore((s) => s.definirStatusArtigo);
  const definirTexto = useStore((s) => s.definirTextoArtigo);
  const adicionarFlashcard = useStore((s) => s.adicionarFlashcard);
  const removerExtra = useStore((s) => s.removerExtra);
  const [aberto, setAberto] = useState(abertoInicial);
  const [texto, setTexto] = useState(estado?.texto ?? '');
  const [aviso, setAviso] = useState('');
  const status = estado?.status ?? 'nao_lido';
  const atual = STATUS.find((s) => s.id === status)!;

  const criarCartao = () => {
    if (!texto.trim()) return setAviso('Cole o texto oficial antes de criar o flashcard.');
    const ok = adicionarFlashcard({ frente: `${sigla} – ${d.rotulo}: o que diz o dispositivo?`, verso: texto.trim(), origem: 'artigo', ref: d.id, materia });
    setAviso(ok ? 'Flashcard criado (aba Revisão).' : 'Já existe um flashcard deste artigo.');
  };

  return (
    <li className="rounded-xl border border-slate-200 dark:border-slate-800">
      <button className="flex min-h-[48px] w-full items-center justify-between gap-2 px-3 text-left" onClick={() => setAberto(!aberto)}>
        <span className="font-medium">
          {d.rotulo} {d.extra && <span className="text-xs font-normal text-slate-500">(adicionado por você)</span>}
          {estado?.texto?.trim() && <span className="ml-1 text-xs text-emerald-600" title="texto oficial colado">●</span>}
        </span>
        <span className={cx('rounded-full px-2 py-0.5 text-xs', atual.cls)}>{atual.rotulo}</span>
      </button>
      {aberto && (
        <div className="space-y-3 border-t border-slate-200 p-3 dark:border-slate-800">
          <div className="grid grid-cols-4 gap-1">
            {STATUS.map((s) => (
              <button key={s.id} onClick={() => definirStatus(d.id, s.id)}
                className={cx('min-h-[40px] rounded-lg text-xs font-medium', status === s.id ? s.cls : 'bg-slate-100 dark:bg-slate-800')}>
                {s.rotulo}
              </button>
            ))}
          </div>
          <textarea
            className={cx(campo, 'texto-pre text-sm')}
            rows={texto ? 6 : 3}
            placeholder={`Cole aqui o texto oficial do ${d.rotulo} (${sigla})`}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onBlur={() => texto !== (estado?.texto ?? '') && definirTexto(d.id, texto)}
          />
          <div className="flex flex-wrap gap-2">
            <Botao variante="secundario" onClick={criarCartao}>Criar flashcard</Botao>
            {d.extra && <Botao variante="fantasma" onClick={() => removerExtra(d.id)}>Remover</Botao>}
          </div>
          {aviso && <p className="text-sm text-slate-600 dark:text-slate-400">{aviso}</p>}
        </div>
      )}
    </li>
  );
}

function RodapeTopico({ topico, lei }: { topico: string; lei: string }) {
  const nota = useStore((s) => s.notasTopico[topico] ?? '');
  const definirNota = useStore((s) => s.definirNotaTopico);
  const adicionarExtra = useStore((s) => s.adicionarExtra);
  const [texto, setTexto] = useState(nota);
  const [novo, setNovo] = useState('');
  const [aberto, setAberto] = useState(Boolean(nota));
  const artigos = useStore((s) => s.artigos);
  const extras = useStore((s) => s.extras);
  const t = topicoPorId[topico];
  const sigla = leiPorId[lei]?.sigla ?? lei;
  const contextoTopico = [
    `Tópico: ${t?.nome ?? topico} (${t ? resumoArtigos(t) : sigla}).`,
    nota && `Anotações do aluno: ${nota}`,
    ...(t ? [...dispositivosDoTopico(t), ...extras.filter((e) => e.topico === topico)] : [])
      .filter((d) => artigos[d.id]?.texto?.trim())
      .map((d) => `${sigla}, ${d.rotulo} (texto oficial colado pelo aluno):\n${artigos[d.id]!.texto!.trim()}`)
  ].filter(Boolean).join('\n\n');

  return (
    <div className="mt-3 space-y-2 border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
      <TutorExpansivel rotulo="💬 Tirar dúvida deste tópico com a IA" contexto={contextoTopico}
        sugestoes={['Resuma os pontos mais cobrados', 'Quais as pegadinhas da VUNESP aqui?', 'Faça um quadro comparativo dos prazos']} />
      <GerarQuestoesIA topico={topico} />
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <Link to={`/questoes?topico=${topico}`} className="font-medium text-blue-800 dark:text-blue-300">Questões deste tópico →</Link>
        <button className="text-slate-600 dark:text-slate-400" onClick={() => setAberto(!aberto)}>{aberto ? 'Fechar anotações' : 'Anotações do tópico'}</button>
      </div>
      {aberto && (
        <>
          <textarea className={cx(campo, 'text-sm')} rows={3} placeholder="Resumo, macetes, pegadinhas…" value={texto}
            onChange={(e) => setTexto(e.target.value)} onBlur={() => definirNota(topico, texto)} />
          <div className="flex gap-2">
            <input className={cx(campo, 'py-1.5 text-sm')} placeholder="Adicionar dispositivo (ex.: 154-A)" value={novo} onChange={(e) => setNovo(e.target.value)} />
            <Botao variante="secundario" disabled={!novo.trim()} onClick={() => { adicionarExtra(lei, topico, novo.trim()); setNovo(''); }}>Adicionar</Botao>
          </div>
          <p className="text-xs text-slate-500">Use para incluir artigos com letra (ex.: 289-A) que você confirmar no texto oficial dentro das faixas do edital.</p>
        </>
      )}
    </div>
  );
}
