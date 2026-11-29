import { Link } from 'react-router-dom';
import { Barra, COR_FUNDO, Titulo, pct } from '../components/ui';
import { edital, materiaPorId, todosDispositivos } from '../lib/edital';
import { useStore } from '../store/store';

export default function LeiSeca() {
  const artigos = useStore((s) => s.artigos);
  const extras = useStore((s) => s.extras);

  return (
    <div>
      <Titulo sub={`Só os artigos cobrados no edital (legislação vigente até ${edital.concurso.legislacaoVigenteAte}). Cole o texto oficial de cada um: ele vira base para questões e flashcards.`}>
        Lei seca
      </Titulo>
      <ul className="space-y-2">
        {edital.leis.map((l) => {
          const ds = [...todosDispositivos, ...extras].filter((d) => d.lei === l.id);
          const st = (s: string) => ds.filter((d) => (artigos[d.id]?.status ?? 'nao_lido') === s).length;
          const lidos = ds.length - st('nao_lido');
          const comTexto = ds.filter((d) => artigos[d.id]?.texto?.trim()).length;
          const m = materiaPorId[l.materia];
          return (
            <li key={l.id}>
              <Link to={`/lei-seca/${l.id}`} className="block rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className={`h-2.5 w-2.5 rounded-full ${COR_FUNDO[m.cor]}`} />{m.nome}
                </div>
                <p className="mt-0.5 font-medium leading-snug">{l.nome}</p>
                <div className="mt-2 flex items-center gap-3">
                  <Barra valor={pct(lidos, ds.length)} cor={COR_FUNDO[m.cor]} />
                  <span className="shrink-0 text-xs text-slate-500">{lidos}/{ds.length}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Dominados: {st('dominado')} · Revisados: {st('revisado')} · Texto colado: {comTexto}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
