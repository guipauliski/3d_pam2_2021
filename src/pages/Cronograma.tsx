import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Selo, Titulo, cx } from '../components/ui';
import { diferencaDias, formatarCurta, hoje, nomeDiaSemana } from '../lib/datas';
import { edital } from '../lib/edital';
import type { DiaPlano, TipoDia } from '../lib/types';
import { useStore } from '../store/store';

export const ROTULO_DIA: Record<TipoDia, { txt: string; tom: 'azul' | 'verde' | 'amarelo' | 'roxo' | 'vermelho' | 'cinza' }> = {
  estudo: { txt: 'Estudo', tom: 'azul' },
  revisao: { txt: 'Revisão', tom: 'verde' },
  simulado: { txt: 'Simulado', tom: 'roxo' },
  reta_final: { txt: 'Reta final', tom: 'amarelo' },
  vespera: { txt: 'Véspera', tom: 'vermelho' },
  folga: { txt: 'Adiado', tom: 'cinza' }
};

export default function Cronograma() {
  const plano = useStore((s) => s.plano);
  const [ocultarFeitos, setOcultarFeitos] = useState(false);
  const h = hoje();
  const refHoje = useRef<HTMLLIElement>(null);

  const semanas = useMemo(() => {
    const grupos: { n: number; dias: DiaPlano[] }[] = [];
    for (const d of plano) {
      const n = Math.floor(diferencaDias(edital.concurso.inicioCronograma, d.data) / 7) + 1;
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
