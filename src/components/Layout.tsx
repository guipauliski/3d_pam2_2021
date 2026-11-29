import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { cx } from './ui';

export type Tema = 'claro' | 'escuro' | 'sistema';

export function aplicarTema(t: Tema) {
  try { localStorage.setItem('oj-tema', t); } catch { /* sem armazenamento */ }
  // No claude.ai, o tema escolhido no app chega como data-theme no <html>.
  const host = document.documentElement.getAttribute('data-theme');
  const sistemaEscuro = host ? host === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const escuro = t === 'escuro' || (t === 'sistema' && sistemaEscuro);
  document.documentElement.classList.toggle('dark', escuro);
}

export function lerTema(): Tema {
  try { return (localStorage.getItem('oj-tema') as Tema) || 'sistema'; } catch { return 'sistema'; }
}

const ITENS = [
  { to: '/', rotulo: 'Início', icone: 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z' },
  { to: '/cronograma', rotulo: 'Cronograma', icone: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z' },
  { to: '/lei-seca', rotulo: 'Lei seca', icone: 'M12 6v14M12 6c-2-1.5-5-2-8-1v14c3-1 6-.5 8 1 2-1.5 5-2 8-1V5c-3-1-6-.5-8 1z' },
  { to: '/questoes', rotulo: 'Questões', icone: 'M9 9a3 3 0 115 2.2c-1 .7-2 1.3-2 2.8M12 18h.01M12 22a10 10 0 100-20 10 10 0 000 20z' },
  { to: '/mais', rotulo: 'Mais', icone: 'M4 6h16M4 12h16M4 18h16' }
];

const MAIS = ['/mais', '/simulados', '/discursiva', '/revisao', '/atualidades', '/config'];

export function Layout({ children }: { children: ReactNode }) {
  const loc = useLocation();
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col">
      {!online && <div className="bg-amber-500 px-4 py-1 text-center text-xs font-medium text-amber-950">Sem internet – seus dados continuam salvos no aparelho.</div>}
      <main className="flex-1 px-4 pb-28 pt-4 sm:px-6">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <ul className="mx-auto grid max-w-3xl grid-cols-5">
          {ITENS.map((i) => {
            const ativoMais = i.to === '/mais' && MAIS.some((p) => loc.pathname.startsWith(p));
            return (
              <li key={i.to}>
                <NavLink
                  to={i.to}
                  end={i.to === '/'}
                  className={({ isActive }) =>
                    cx('flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
                      isActive || ativoMais ? 'text-blue-800 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400')
                  }
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={i.icone} />
                  </svg>
                  {i.rotulo}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
