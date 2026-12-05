import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Barra, Cartao, Titulo, cx, pct } from '../components/ui';
import { CHECKLIST_VUNESP, progressoChecklist } from '../lib/checklist';
import { useStore } from '../store/store';

export default function Checklist() {
  const marcados = useStore((s) => s.checklistVunesp);
  const marcar = useStore((s) => s.marcarChecklist);
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(['vizinhos', 'q71']));
  const total = progressoChecklist(marcados);
  const alternar = (id: string) => setAbertos((a) => { const n = new Set(a); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <div className="space-y-4">
      <Titulo voltar="/mais" sub="O que a VUNESP mais explora em Oficial de Justiça. Marque conforme revisar: fica salvo no aparelho e no backup.">
        Checklist de revisão VUNESP
      </Titulo>
      <Cartao>
        <div className="mb-1 flex justify-between text-sm"><span>Revisado</span><b>{total.feitos}/{total.total}</b></div>
        <Barra valor={pct(total.feitos, total.total)} />
      </Cartao>
      {CHECKLIST_VUNESP.map((g) => {
        const feitos = g.itens.filter((i) => marcados[i.id]).length;
        const aberto = abertos.has(g.id);
        return (
          <Cartao key={g.id}>
            <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => alternar(g.id)} aria-expanded={aberto}>
              <span>
                <span className="block font-semibold leading-snug">{g.titulo}</span>
                {g.descricao && <span className="mt-0.5 block text-xs text-slate-500">{g.descricao}</span>}
              </span>
              <span className={cx('shrink-0 text-sm font-semibold', feitos === g.itens.length ? 'text-emerald-600' : 'text-slate-500')}>{feitos}/{g.itens.length} {aberto ? '▲' : '▼'}</span>
            </button>
            {aberto && (
              <ul className="mt-3 space-y-1">
                {g.itens.map((i) => (
                  <li key={i.id} className="flex items-start gap-2">
                    <label className="flex min-h-[40px] flex-1 items-start gap-2 text-sm">
                      <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={!!marcados[i.id]} onChange={(e) => marcar(i.id, e.target.checked)} />
                      <span className={cx(marcados[i.id] && 'text-slate-500 line-through')}>
                        {i.texto}
                        {i.detalhe && <span className="block text-xs text-slate-500 no-underline">{i.detalhe}</span>}
                      </span>
                    </label>
                    {i.link && <Link to={i.link} className="shrink-0 pt-0.5 text-sm text-blue-800 dark:text-blue-300">lei →</Link>}
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        );
      })}
    </div>
  );
}
