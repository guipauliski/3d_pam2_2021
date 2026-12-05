// Selos de "caiu em" e mapa de calor da incidência 2023/2024 por faixa.
import { Link } from 'react-router-dom';
import { topicoPorId } from '../lib/edital';
import {
  MATERIAS_RAIOX, ROTULO_CALOR, anosPorDispositivo, faixasDaMateria, nivelCalor, nomeCurto, rotuloCaiu, totalFaixa
} from '../lib/incidencia';
import type { FaixaIncidencia } from '../lib/types';
import { cx } from './ui';

export const COR_CALOR = [
  'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  'bg-orange-300 text-orange-950 dark:bg-orange-800 dark:text-orange-50',
  'bg-red-600 text-white dark:bg-red-700'
];

export function SeloCaiu({ id }: { id: string }) {
  const r = rotuloCaiu(anosPorDispositivo.get(id));
  if (!r) return null;
  const dois = r === 'Caiu nos dois';
  return (
    <span className={cx('inline-flex items-center whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-none',
      dois ? 'bg-red-600 text-white' : 'bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200')}>
      {r}
    </span>
  );
}

export function ChipFaixa({ f }: { f: FaixaIncidencia }) {
  const t = totalFaixa(f);
  return (
    <span className={cx('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-none', COR_CALOR[nivelCalor(t)])}
      title={`${f.nome}: ${f.incidencia['2023']} questão(ões) em 2023 e ${f.incidencia['2024']} em 2024`}>
      🔥 {t ? `${t} ${t === 1 ? 'questão' : 'questões'}` : 'não caiu'}
    </span>
  );
}

export function LegendaCalor() {
  return (
    <div className="flex flex-wrap gap-1 text-[11px]">
      {ROTULO_CALOR.map((r, i) => <span key={r} className={cx('rounded px-2 py-0.5', COR_CALOR[i])}>{r}</span>)}
    </div>
  );
}

function linkFaixa(f: FaixaIncidencia) {
  const t = topicoPorId[f.topicos[0]];
  return t?.lei ? `/lei-seca/${t.lei}?topico=${t.id}` : '/lei-seca';
}

/** Mapa de calor: uma linha por matéria do Raio-X, um bloco por faixa (cor = questões em 2023 + 2024). */
export function MapaCalor() {
  return (
    <div className="space-y-4">
      <LegendaCalor />
      {MATERIAS_RAIOX.map((m) => (
        <div key={m.id}>
          <p className="mb-1 text-sm font-semibold">
            {m.nome} <span className="font-normal text-slate-500">· {m['2023']} q. em 2023 · {m['2024']} em 2024 · projeção 2026: ≈{m.projecao2026}</span>
          </p>
          <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {faixasDaMateria(m.id).map((f) => {
              const t = totalFaixa(f);
              return (
                <li key={f.id}>
                  <Link to={linkFaixa(f)} className={cx('flex h-full flex-col justify-between rounded-lg p-2 text-xs leading-snug', COR_CALOR[nivelCalor(t)])}>
                    <span className="font-medium">{nomeCurto(f)}</span>
                    <span className="mt-1 opacity-90">{f.incidencia['2023']} + {f.incidencia['2024']} = <b>{t}</b></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
