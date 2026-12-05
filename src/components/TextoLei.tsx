import { useState } from 'react';
import { separarRotulo, type TextoArtigo } from '../lib/textosLei';
import { cx } from './ui';

const RECUO: Record<string, string> = {
  inc: 'pl-4', ali: 'pl-8', par: 'mt-1.5', pena: 'italic text-slate-600 dark:text-slate-400', note: 'text-xs italic text-slate-500'
};

export function TextoLei({ a }: { a: TextoArtigo }) {
  const [verEx, setVerEx] = useState(false);
  return (
    <div className="space-y-1 text-[15px] leading-relaxed">
      {a.rub && <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{a.rub}</p>}
      {a.p.map(([c, t], i) => {
        if (c === 'rub') return a.rub === t ? null : <p key={i} className="pt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t}</p>;
        const [rot, resto] = separarRotulo(t);
        return <p key={i} className={cx(RECUO[c])}>{rot && <b>{rot}</b>}{resto}</p>;
      })}
      {!!a.ex?.length && (
        <div className="pt-1">
          <button className="text-sm font-medium text-blue-800 dark:text-blue-300" onClick={() => setVerEx(!verEx)}>
            {verEx ? 'Esconder exemplo prático' : 'Ver exemplo prático'}
          </button>
          {verEx && a.ex.map((e, i) => (
            <p key={i} className="mt-1 rounded-lg bg-amber-50 p-2 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">{e}</p>
          ))}
        </div>
      )}
    </div>
  );
}
