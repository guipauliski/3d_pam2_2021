import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChipFaixa, SeloCaiu } from '../components/Incidencia';
import { TextoLei } from '../components/TextoLei';
import { Botao, Cartao, Selo, Titulo, campo, cx } from '../components/ui';
import { dispositivosDoTopico, edital, leiPorId, resumoArtigos } from '../lib/edital';
import { faixasDoTopico, jaCaiu, nomeCurto } from '../lib/incidencia';
import { textoCorrido, useTextosLei, type TextoArtigo } from '../lib/textosLei';
import type { Dispositivo, StatusArtigo } from '../lib/types';
import { nivelInfo, nivelPorArtigo } from '../lib/prioridade';
import { STATUS } from '../lib/statusArtigo';
import { useStore } from '../store/store';


export default function LeiDetalhe() {
  const { lei: leiId = '' } = useParams();
  const [params] = useSearchParams();
  const lei = leiPorId[leiId];
  const extras = useStore((s) => s.extras);
  const artigos = useStore((s) => s.artigos);
  const [filtro, setFiltro] = useState<StatusArtigo | 'todos'>('todos');
  const [soCairam, setSoCairam] = useState(params.get('caiu') === '1');
  const textos = useTextosLei();
  const [verTexto, setVerTexto] = useState(() => { try { return localStorage.getItem('oj-ver-texto') !== '0'; } catch { return true; } });
  const mudarVerTexto = (v: boolean) => { setVerTexto(v); try { localStorage.setItem('oj-ver-texto', v ? '1' : '0'); } catch { /* sem armazenamento */ } };
  const alvo = params.get('topico');
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(alvo ? [alvo] : []));
  const alternar = (id: string) => setAbertos((a) => { const n = new Set(a); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const temTexto = Boolean(textos);
  // Vindo do cronograma (?topico=…): mostra só o trecho da sessão; "Ver a lei inteira" libera o resto.
  const [soTopico, setSoTopico] = useState(Boolean(alvo));
  // Rola até o tópico pedido; de novo quando o texto chega (a página cresce acima dele).
  useEffect(() => {
    if (alvo && !soTopico) document.getElementById(alvo)?.scrollIntoView({ block: 'start' });
  }, [alvo, temTexto, soTopico]);

  if (!lei) return <Titulo voltar="/lei-seca">Lei não encontrada</Titulo>;
  const todosTopicos = edital.topicos.filter((t) => t.lei === lei.id);
  const topicoAlvo = soTopico ? todosTopicos.find((t) => t.id === alvo) : undefined;
  const topicos = topicoAlvo ? [topicoAlvo] : todosTopicos;

  return (
    <div className="space-y-4">
      <Titulo voltar="/lei-seca" sub={`Fonte oficial: ${lei.fonte.nome}`}>{lei.nome}</Titulo>

      <p className="text-xs text-slate-600 dark:text-slate-400">
        O texto de cada artigo já está aqui, o mesmo da aba Lei Seca. Toque no artigo para marcar o status ou criar flashcard.
        Para conferir alguma alteração recente: <a href={lei.fonte.url} target="_blank" rel="noreferrer" className="font-medium text-blue-800 underline dark:text-blue-300">{lei.fonte.nome} ↗</a>
      </p>

      {topicoAlvo && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-blue-50 p-3 text-sm dark:bg-blue-950/40">
          <span>Mostrando só o trecho da sessão: <b>{resumoArtigos(topicoAlvo)}</b></span>
          <button className="shrink-0 font-medium text-blue-800 dark:text-blue-300" onClick={() => setSoTopico(false)}>Ver a lei inteira</button>
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto">
        {[{ id: 'todos', rotulo: 'Todos' } as const, ...STATUS].map((s) => (
          <button key={s.id} onClick={() => setFiltro(s.id)}
            className={cx('min-h-[36px] whitespace-nowrap rounded-full px-3 text-sm', filtro === s.id ? 'bg-blue-800 text-white' : 'bg-slate-200 dark:bg-slate-800')}>
            {s.rotulo}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={verTexto} onChange={(e) => mudarVerTexto(e.target.checked)} />
          Mostrar o texto dos artigos
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={soCairam} onChange={(e) => setSoCairam(e.target.checked)} />
          Só artigos que já caíram (2023/2024)
        </label>
      </div>

      {topicos.map((t) => {
        const ds = [...dispositivosDoTopico(t), ...extras.filter((e) => e.topico === t.id)];
        const visiveis = ds.filter((d) => (filtro === 'todos' || (artigos[d.id]?.status ?? 'nao_lido') === filtro) && (!soCairam || jaCaiu(d.id)));
        if (soCairam && !visiveis.length) return null;
        const faixas = faixasDoTopico(t.id);
        const lidos = ds.filter((d) => (artigos[d.id]?.status ?? 'nao_lido') !== 'nao_lido').length;
        const aberto = abertos.has(t.id) || topicos.length === 1;
        return (
          <section key={t.id} id={t.id} className="scroll-mt-4">
            <Cartao>
              <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => alternar(t.id)} aria-expanded={aberto}>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{t.nome} {t.prioridade && <Selo tom="amarelo">prioridade</Selo>}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{resumoArtigos(t)} · {lidos}/{ds.length} lidos</span>
                  {faixas.length > 0 && (
                    faixas.length === 1 ? <span className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500"><ChipFaixa f={faixas[0]} /> em 2023/24</span> : (
                      <span className="mt-2 block divide-y divide-slate-100 rounded-lg bg-slate-50 px-2 dark:divide-slate-800 dark:bg-slate-800/40">
                        {faixas.map((f) => (
                          <span key={f.id} className="flex items-center justify-between gap-2 py-1.5 text-xs text-slate-600 dark:text-slate-400">
                            <span className="min-w-0">{nomeCurto(f)}</span><ChipFaixa f={f} />
                          </span>
                        ))}
                      </span>
                    )
                  )}
                </span>
                <span className="shrink-0 pt-0.5 text-slate-400">{aberto ? '▲' : '▼'}</span>
              </button>
              {(aberto || soCairam) && (<div className="mt-3">
              {visiveis.length ? (
                <ul className="space-y-2">
                  {visiveis.map((d) => <ArtigoItem key={d.id} d={d} sigla={lei.sigla} materia={lei.materia} abertoInicial={false} texto={verTexto ? textos?.[d.id] : undefined} carregando={verTexto && !textos} incluido={textos?.[d.id]} />)}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Nenhum artigo com esse filtro.</p>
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

function ArtigoItem({ d, sigla, materia, abertoInicial, texto: oficial, carregando, incluido }: {
  d: Dispositivo; sigla: string; materia: string; abertoInicial: boolean;
  texto?: TextoArtigo; carregando?: boolean; incluido?: TextoArtigo;
}) {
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
    const verso = texto.trim() || (incluido ? textoCorrido(incluido) : '');
    if (!verso) return setAviso('Este artigo ainda não tem texto. Cole o texto oficial antes de criar o flashcard.');
    const ok = adicionarFlashcard({ frente: `${sigla} – ${d.rotulo}: o que diz o dispositivo?`, verso, origem: 'artigo', ref: d.id, materia });
    setAviso(ok ? 'Flashcard criado (aba Revisão).' : 'Já existe um flashcard deste artigo.');
  };

  return (
    <li className="rounded-xl border border-slate-200 dark:border-slate-800">
      <button className="flex min-h-[48px] w-full items-start justify-between gap-2 px-3 py-2.5 text-left" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-1.5 font-semibold">
            {d.rotulo}
            {d.extra && <span className="text-xs font-normal text-slate-500">(adicionado por você)</span>}
            {estado?.texto?.trim() && <span className="text-xs text-emerald-600" title="você tem anotações neste artigo">✎</span>}
          </span>
          {(jaCaiu(d.id) || (nivelPorArtigo.get(d.id) ?? 0) >= 2) && (
            <span className="mt-1 flex flex-wrap gap-1">
              {(nivelPorArtigo.get(d.id) ?? 0) >= 2 && (
                <span className={cx('inline-flex whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-none', nivelInfo(nivelPorArtigo.get(d.id)!).cls)}>
                  {nivelInfo(nivelPorArtigo.get(d.id)!).rotulo}
                </span>
              )}
              <SeloCaiu id={d.id} />
            </span>
          )}
        </span>
        <span className={cx('mt-0.5 shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold leading-none', atual.cls)}>{atual.rotulo}</span>
      </button>
      {oficial && (
        <div className="border-t border-slate-100 px-3 pb-3 pt-2 dark:border-slate-800">
          <TextoLei a={oficial} />
          {status === 'nao_lido' && !aberto && (
            <button className="mt-2 min-h-[36px] rounded-lg bg-slate-100 px-3 text-sm font-medium dark:bg-slate-800" onClick={() => definirStatus(d.id, 'lido')}>✓ Marcar como lido</button>
          )}
        </div>
      )}
      {carregando && <p className="px-3 pb-2 text-xs text-slate-500">Carregando o texto…</p>}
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
            placeholder={`Suas anotações sobre o ${d.rotulo} (${sigla}): macetes, pegadinhas, o que mudou…`}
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

  return (
    <div className="mt-3 space-y-2 border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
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
