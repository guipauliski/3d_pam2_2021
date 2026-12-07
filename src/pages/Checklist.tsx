import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Barra, Cartao, Titulo, cx, pct } from '../components/ui';
import { SeloCaiu } from '../components/Incidencia';
import { rotuloDispositivo } from '../components/QuestaoCard';
import { TextoLei } from '../components/TextoLei';
import { CHECKLIST_VUNESP, artigosDaFaixa, progressoChecklist, type ItemChecklist } from '../lib/checklist';
import { useTextosLei } from '../lib/textosLei';
import { useStore } from '../store/store';

/** Texto dos artigos do item, direto no checklist (sem sair da página nem ir ao Planalto). */
function ArtigosDoItem({ item }: { item: ItemChecklist }) {
  const textos = useTextosLei();
  const [todos, setTodos] = useState(false);
  const faixa = item.faixa ? artigosDaFaixa(item.faixa) : undefined;
  const ids = faixa ? (faixa.cairam.length && !todos ? faixa.cairam : [...faixa.cairam, ...faixa.outros]) : item.arts ?? [];
  const resto = faixa && faixa.cairam.length && !todos ? faixa.outros.length : 0;
  if (!textos) return <p className="mt-2 text-sm text-slate-500">Carregando o texto da lei…</p>;
  return (
    <div className="mt-2 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
      {faixa && faixa.cairam.length > 0 && !todos && <p className="text-xs text-slate-500">Primeiro os artigos que já caíram em 2023/2024.</p>}
      {ids.map((id) => (
        <div key={id}>
          <p className="mb-1 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-blue-900 dark:text-blue-300">
            {rotuloDispositivo(id)} <SeloCaiu id={id} />
          </p>
          {textos[id] ? <TextoLei a={textos[id]} /> : <p className="text-sm text-slate-500">Texto indisponível – abra pela aba Lei seca.</p>}
        </div>
      ))}
      {resto > 0 && (
        <button className="text-sm font-medium text-blue-800 dark:text-blue-300" onClick={() => setTodos(true)}>
          Ver os outros {resto} artigos da faixa
        </button>
      )}
      {item.nota && <p className="text-xs italic text-slate-500">{item.nota}</p>}
    </div>
  );
}

export default function Checklist() {
  const marcados = useStore((s) => s.checklistVunesp);
  const marcar = useStore((s) => s.marcarChecklist);
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(['vizinhos', 'q71']));
  const [leiAberta, setLeiAberta] = useState<string>();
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
                  <li key={i.id}>
                  <div className="flex items-start gap-2">
                    <label className="flex min-h-[40px] flex-1 items-start gap-2 text-sm">
                      <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={!!marcados[i.id]} onChange={(e) => marcar(i.id, e.target.checked)} />
                      <span className={cx(marcados[i.id] && 'text-slate-500 line-through')}>
                        {i.texto}
                        {i.detalhe && <span className="block text-xs text-slate-500 no-underline">{i.detalhe}</span>}
                      </span>
                    </label>
                    {i.arts || i.faixa ? (
                      <button className="shrink-0 pt-0.5 text-sm font-medium text-blue-800 dark:text-blue-300" aria-expanded={leiAberta === i.id}
                        onClick={() => setLeiAberta(leiAberta === i.id ? undefined : i.id)}>
                        {leiAberta === i.id ? 'fechar ▲' : 'ver lei ▼'}
                      </button>
                    ) : i.link && <Link to={i.link} className="shrink-0 pt-0.5 text-sm text-blue-800 dark:text-blue-300">lei →</Link>}
                  </div>
                  {leiAberta === i.id && <ArtigosDoItem item={i} />}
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
