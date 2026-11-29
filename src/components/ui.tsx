// Componentes visuais reutilizáveis (Tailwind). Mobile-first: alvos de toque ≥ 44 px.
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

// Tailwind só gera classes que aparecem literalmente no código, por isso o mapa explícito.
export const COR_FUNDO: Record<string, string> = {
  sky: 'bg-sky-500', violet: 'bg-violet-500', rose: 'bg-rose-500', amber: 'bg-amber-500', red: 'bg-red-500',
  emerald: 'bg-emerald-500', blue: 'bg-blue-500', teal: 'bg-teal-500', orange: 'bg-orange-500', lime: 'bg-lime-500',
  cyan: 'bg-cyan-500', indigo: 'bg-indigo-500', fuchsia: 'bg-fuchsia-500', slate: 'bg-slate-400'
};

export function Cartao({ children, className, titulo, acao }: { children: ReactNode; className?: string; titulo?: ReactNode; acao?: ReactNode }) {
  return (
    <section className={cx('rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900', className)}>
      {(titulo || acao) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {titulo && <h2 className="text-base font-semibold">{titulo}</h2>}
          {acao}
        </div>
      )}
      {children}
    </section>
  );
}

type Variante = 'primario' | 'secundario' | 'perigo' | 'fantasma' | 'sucesso';
const VARIANTES: Record<Variante, string> = {
  primario: 'bg-blue-800 text-white hover:bg-blue-900 dark:bg-blue-600 dark:hover:bg-blue-500',
  secundario: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
  perigo: 'bg-red-600 text-white hover:bg-red-700',
  sucesso: 'bg-emerald-600 text-white hover:bg-emerald-700',
  fantasma: 'text-blue-800 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-slate-800'
};

export function Botao({ variante = 'primario', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTES[variante], className
      )}
    />
  );
}

export function LinkBotao({ to, children, variante = 'primario', className }: { to: string; children: ReactNode; variante?: Variante; className?: string }) {
  return (
    <Link to={to} className={cx('inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition', VARIANTES[variante], className)}>
      {children}
    </Link>
  );
}

export function Barra({ valor, cor = 'bg-blue-700 dark:bg-blue-500', className }: { valor: number; cor?: string; className?: string }) {
  const v = Math.max(0, Math.min(100, valor));
  return (
    <div className={cx('h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800', className)} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx('h-full rounded-full transition-all', cor)} style={{ width: `${v}%` }} />
    </div>
  );
}

export function Selo({ children, tom = 'cinza' }: { children: ReactNode; tom?: 'cinza' | 'azul' | 'verde' | 'vermelho' | 'amarelo' | 'roxo' }) {
  const t = {
    cinza: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    azul: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
    verde: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    vermelho: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
    amarelo: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300',
    roxo: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300'
  }[tom];
  return <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', t)}>{children}</span>;
}

export function Titulo({ children, sub, voltar }: { children: ReactNode; sub?: ReactNode; voltar?: string }) {
  return (
    <header className="mb-4">
      {voltar && <Link to={voltar} className="mb-1 inline-block text-sm text-blue-800 dark:text-blue-300">← Voltar</Link>}
      <h1 className="text-xl font-bold leading-tight">{children}</h1>
      {sub && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{sub}</p>}
    </header>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700">{children}</p>;
}

export function Abas<T extends string>({ abas, atual, onChange }: { abas: { id: T; rotulo: string }[]; atual: T; onChange: (t: T) => void }) {
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
      {abas.map((a) => (
        <button
          key={a.id}
          onClick={() => onChange(a.id)}
          className={cx(
            'min-h-[40px] flex-1 whitespace-nowrap rounded-lg px-3 text-sm font-medium',
            atual === a.id ? 'bg-white shadow-sm dark:bg-slate-950' : 'text-slate-600 dark:text-slate-400'
          )}
        >
          {a.rotulo}
        </button>
      ))}
    </div>
  );
}

export const campo =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950';

export function Rotulo({ children, texto }: { children: ReactNode; texto: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">{texto}</span>
      {children}
    </label>
  );
}

export function pct(a: number, b: number) {
  return b ? Math.round((a / b) * 100) : 0;
}

/** Baixa um texto como arquivo (backup, modelos). */
export function baixarArquivo(nome: string, conteudo: string, tipo = 'application/json') {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function lerArquivo(arquivo: File): Promise<string> {
  return new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => erro(r.error);
    r.readAsText(arquivo, 'utf-8');
  });
}
