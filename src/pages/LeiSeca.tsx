import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapaCalor } from '../components/Incidencia';
import { Barra, COR_FUNDO, Cartao, Titulo, pct } from '../components/ui';
import { edital, materiaPorId, todosDispositivos } from '../lib/edital';
import { jaCaiu } from '../lib/incidencia';
import { useStore } from '../store/store';

export default function LeiSeca() {
  const artigos = useStore((s) => s.artigos);
  const extras = useStore((s) => s.extras);
  const [verMapa, setVerMapa] = useState(true);

  return (
    <div>
      <Titulo sub={`Só os artigos cobrados no edital (legislação vigente até ${edital.concurso.legislacaoVigenteAte}). Cole o texto oficial de cada um: ele vira base para questões e flashcards.`}>
        Lei seca
      </Titulo>
      <Cartao className="mb-4" titulo="Mapa de incidência (2023 + 2024)" acao={
        <button className="text-sm font-medium text-blue-800 dark:text-blue-300" onClick={() => setVerMapa(!verMapa)}>{verMapa ? 'Ocultar' : 'Mostrar'}</button>
      }>
        {verMapa ? <MapaCalor /> : <p className="text-sm text-slate-500">Questões por faixa do Anexo VIII nas provas de 2023 e 2024.</p>}
        <p className="mt-3 text-xs text-slate-500">Fonte: {edital.fonteIncidencia}. Toque numa faixa para abrir os artigos.</p>
      </Cartao>
      <ul className="space-y-2">
        {edital.leis.map((l) => {
          const ds = [...todosDispositivos, ...extras].filter((d) => d.lei === l.id);
          const st = (s: string) => ds.filter((d) => (artigos[d.id]?.status ?? 'nao_lido') === s).length;
          const lidos = ds.length - st('nao_lido');
          const comTexto = ds.filter((d) => artigos[d.id]?.texto?.trim()).length;
          const cairam = ds.filter((d) => jaCaiu(d.id)).length;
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
                  {cairam > 0 && <> · <span className="font-semibold text-orange-700 dark:text-orange-300">{cairam} já caíram</span></>}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
