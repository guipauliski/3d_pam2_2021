import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Botao, Cartao, Selo, Titulo, campo, cx } from '../components/ui';
import { fasesPadrao, validarFases } from '../lib/cronograma';
import { diferencaDias, formatarCurta, hoje, nomeDiaSemana } from '../lib/datas';
import type { DiaPlano, FaseCronograma, TipoDia } from '../lib/types';
import { useStore } from '../store/store';

export const ROTULO_DIA: Record<TipoDia, { txt: string; tom: 'azul' | 'verde' | 'amarelo' | 'roxo' | 'vermelho' | 'cinza' }> = {
  estudo: { txt: 'Estudo', tom: 'azul' },
  revisao: { txt: 'Revisão', tom: 'verde' },
  simulado: { txt: 'Simulado', tom: 'roxo' },
  reta_final: { txt: 'Revisão final', tom: 'amarelo' },
  vespera: { txt: 'Véspera', tom: 'vermelho' },
  folga: { txt: 'Adiado', tom: 'cinza' }
};

export default function Cronograma() {
  const plano = useStore((s) => s.plano);
  const fases = useStore((s) => s.fases);
  const [ocultarFeitos, setOcultarFeitos] = useState(false);
  const [editarFases, setEditarFases] = useState(false);
  const h = hoje();
  const refHoje = useRef<HTMLLIElement>(null);

  const semanas = useMemo(() => {
    const grupos: { n: number; dias: DiaPlano[] }[] = [];
    for (const d of plano) {
      const n = Math.floor(diferencaDias(plano[0].data, d.data) / 7) + 1;
      if (!grupos.length || grupos[grupos.length - 1].n !== n) grupos.push({ n, dias: [] });
      grupos[grupos.length - 1].dias.push(d);
    }
    return grupos;
  }, [plano]);

  useEffect(() => {
    refHoje.current?.scrollIntoView({ block: 'center' });
  }, []);

  const feitos = plano.filter((d) => d.feito).length;

  return (
    <div>
      <Titulo sub={`${plano.length} dias · ${feitos} concluídos · 2 h por dia · prova em 14/03/2027`}>Cronograma</Titulo>
      <Cartao className="mb-4" titulo="Fases" acao={
        <button className="text-sm font-medium text-blue-800 dark:text-blue-300" onClick={() => setEditarFases(!editarFases)}>{editarFases ? 'Fechar' : 'Editar datas'}</button>
      }>
        {editarFases ? <EditorFases fases={fases} onFechar={() => setEditarFases(false)} /> : (
          <ul className="space-y-1 text-sm">
            {fases.map((f) => (
              <li key={f.id} className={cx('flex justify-between gap-2', h >= f.inicio && h <= f.fim && 'font-semibold text-blue-800 dark:text-blue-300')}>
                <span>{f.nome}</span><span className="shrink-0 tabular-nums">{formatarCurta(f.inicio)} a {formatarCurta(f.fim)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-slate-500">Português (20 min) e Conhecimentos Gerais (20 min) entram em todo dia de estudo, do começo ao fim.</p>
      </Cartao>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button className="min-h-[40px] rounded-xl bg-blue-800 px-4 text-sm font-medium text-white" onClick={() => refHoje.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Ir para hoje</button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={ocultarFeitos} onChange={(e) => setOcultarFeitos(e.target.checked)} /> Ocultar concluídos
        </label>
      </div>
      <div className="space-y-5">
        {semanas.map((s) => {
          const dias = s.dias.filter((d) => !ocultarFeitos || !d.feito);
          if (!dias.length) return null;
          return (
            <section key={s.n}>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Semana {s.n} · {formatarCurta(s.dias[0].data)} a {formatarCurta(s.dias[s.dias.length - 1].data)}
                {s.dias[0].fase && <span className="ml-1 normal-case tracking-normal text-slate-400">· {fases.find((f) => f.id === s.dias[0].fase)?.nome}</span>}
              </h2>
              <ul className="space-y-2">
                {dias.map((d) => {
                  const r = ROTULO_DIA[d.tipo];
                  const eHoje = d.data === h;
                  const atrasado = d.data < h && !d.feito && d.tipo !== 'folga';
                  return (
                    <li key={d.data} ref={eHoje ? refHoje : undefined}>
                      <Link
                        to={`/cronograma/${d.data}`}
                        className={cx(
                          'flex items-center gap-3 rounded-xl border bg-white p-3 dark:bg-slate-900',
                          eHoje ? 'border-blue-600 ring-2 ring-blue-600/30' : 'border-slate-200 dark:border-slate-800',
                          d.feito && 'opacity-70'
                        )}
                      >
                        <div className="w-12 shrink-0 text-center">
                          <p className="text-[11px] uppercase text-slate-500">{nomeDiaSemana(d.data).slice(0, 3)}</p>
                          <p className="text-lg font-bold leading-none">{formatarCurta(d.data)}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Selo tom={r.tom}>{r.txt}</Selo>
                            {eHoje && <Selo tom="azul">Hoje</Selo>}
                            {atrasado && <Selo tom="vermelho">Pendente</Selo>}
                          </div>
                          <p className="mt-1 line-clamp-2 text-sm font-medium leading-snug">{d.titulo}</p>
                        </div>
                        <span className={cx('text-xl', d.feito ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-700')}>{d.feito ? '✓' : '○'}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function EditorFases({ fases, onFechar }: { fases: FaseCronograma[]; onFechar: () => void }) {
  const definirFases = useStore((s) => s.definirFases);
  const [rascunho, setRascunho] = useState(fases);
  const erros = validarFases(rascunho);
  const mudar = (id: string, campoData: 'inicio' | 'fim', v: string) =>
    setRascunho((r) => r.map((f) => (f.id === id ? { ...f, [campoData]: v } : f)));
  const aplicar = () => {
    if (erros.length) return;
    if (!confirm('Regerar o cronograma com essas datas? Os dias já feitos e as anotações são mantidos.')) return;
    definirFases(rascunho);
    onFechar();
  };
  return (
    <div className="space-y-3">
      {rascunho.map((f) => (
        <fieldset key={f.id}>
          <legend className="mb-1 text-sm font-medium">{f.nome}</legend>
          <div className="grid grid-cols-2 gap-2">
            <input type="date" aria-label={`${f.nome} – início`} className={campo} value={f.inicio} onChange={(e) => mudar(f.id, 'inicio', e.target.value)} />
            <input type="date" aria-label={`${f.nome} – fim`} className={campo} value={f.fim} onChange={(e) => mudar(f.id, 'fim', e.target.value)} />
          </div>
        </fieldset>
      ))}
      {erros.length > 0 && <ul className="list-disc pl-5 text-sm text-red-600">{erros.map((e) => <li key={e}>{e}</li>)}</ul>}
      <div className="flex flex-wrap gap-2">
        <Botao disabled={erros.length > 0} onClick={aplicar}>Aplicar e regerar</Botao>
        <Botao variante="secundario" onClick={() => setRascunho(fasesPadrao())}>Datas padrão</Botao>
      </div>
      <p className="text-xs text-slate-500">O último dia da fase de simulados é a véspera da prova.</p>
    </div>
  );
}
