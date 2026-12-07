import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { CabecalhoQuestao, Explicacao } from '../components/QuestaoCard';
import { Cartao, Titulo, cx } from '../components/ui';
import { formatarData, formatarDuracao } from '../lib/datas';
import { edital } from '../lib/edital';
import { MATERIAS_RAIOX, materiaRaioX } from '../lib/incidencia';
import { ORDEM_BLOCO_II, desempate, minimoAcertos } from '../lib/simulado';
import { useBanco, useStore } from '../store/store';

export default function SimuladoResultado() {
  const { id } = useParams();
  const r = useStore((s) => s.simulados.find((x) => x.id === id));
  const banco = useBanco();
  const [aberta, setAberta] = useState<string>();
  const [soErradas, setSoErradas] = useState(false);

  if (!r) return <Titulo voltar="/simulados">Simulado não encontrado</Titulo>;
  const mapa = new Map(banco.map((q) => [q.id, q]));
  const dp = desempate(r.porGrupo);
  const porMateria = ORDEM_BLOCO_II.map((m) => {
    const qs = r.questoes.map((id) => mapa.get(id)).filter((q) => q && (materiaRaioX[q.materia] ?? q.materia) === m);
    return { m, total: qs.length, acertos: qs.filter((q) => r.respostas[q!.id] === q!.gabarito).length };
  }).filter((x) => x.total > 0);

  return (
    <div className="space-y-4">
      <Titulo voltar="/simulados" sub={`${formatarData(r.data)} · duração ${formatarDuracao(r.duracaoSeg)}`}>{r.nome}</Titulo>

      <div className={cx('rounded-2xl p-5 text-white', r.habilitado ? 'bg-emerald-600' : 'bg-red-600')}>
        <p className="text-sm opacity-90">Nota (0 a 10)</p>
        <p className="text-5xl font-bold">{r.nota.toFixed(2)}</p>
        <p className="mt-1 text-lg font-semibold">{r.habilitado ? 'HABILITADO' : 'ELIMINADO'} · {r.acertos}/{r.total} acertos</p>
        {r.motivos.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm">{r.motivos.map((m) => <li key={m}>{m}</li>)}</ul>}
        {r.tipo === 'mini' && <p className="mt-2 text-xs opacity-90">Minissimulado: a regra dos 50% vale só para os blocos I/II presentes.</p>}
      </div>

      <Cartao titulo="Acertos por bloco">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-slate-500"><th className="py-1">Bloco</th><th>Acertos</th><th>Mínimo</th></tr></thead>
          <tbody>
            {r.porGrupo.map((g) => {
              const info = edital.gruposSimulado.find((x) => x.id === g.grupo)!;
              const elim = g.grupo === 'PT' || g.grupo === 'ESP';
              const min = elim ? minimoAcertos(g.total) : 0;
              return (
                <tr key={g.grupo} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="py-2">{info.nome}</td>
                  <td className={cx('font-semibold', elim && g.acertos < min && 'text-red-600')}>{g.acertos}/{g.total}</td>
                  <td className="text-slate-500">{elim ? min : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Cartao>

      {(dp.blocoII || dp.portugues) && (
        <Cartao titulo="Critérios de desempate">
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {dp.blocoII && <li>Acertos em Conhecimentos Específicos (Bloco II): <b>{dp.blocoII.acertos}/{dp.blocoII.total}</b></li>}
            {dp.portugues && <li>Acertos em Língua Portuguesa: <b>{dp.portugues.acertos}/{dp.portugues.total}</b></li>}
          </ol>
          <p className="mt-2 text-xs text-slate-500">Na sua CJ só 8 discursivas são corrigidas: a classificação na objetiva (e esses desempates) decide.</p>
        </Cartao>
      )}

      {porMateria.length > 0 && (
        <Cartao titulo="Bloco II por matéria">
          <ul className="space-y-1 text-sm">
            {porMateria.map((x) => (
              <li key={x.m} className="flex justify-between">
                <span>{MATERIAS_RAIOX.find((m) => m.id === x.m)!.nome}</span>
                <b className={x.acertos / x.total < 0.5 ? 'text-red-600' : ''}>{x.acertos}/{x.total}</b>
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      <Cartao titulo="Correção questão a questão" acao={
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={soErradas} onChange={(e) => setSoErradas(e.target.checked)} />Só erradas</label>
      }>
        <ul className="space-y-2">
          {r.questoes.map((qid, n) => {
            const q = mapa.get(qid);
            if (!q) return null;
            const marcada = r.respostas[qid];
            const certa = marcada === q.gabarito;
            if (soErradas && certa) return null;
            return (
              <li key={qid} className="rounded-xl border border-slate-200 dark:border-slate-800">
                <button className="flex min-h-[48px] w-full items-center gap-3 px-3 text-left" onClick={() => setAberta(aberta === qid ? undefined : qid)}>
                  <span className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white', certa ? 'bg-emerald-600' : marcada ? 'bg-red-600' : 'bg-slate-400')}>{n + 1}</span>
                  <span className="line-clamp-2 text-sm">{q.enunciado}</span>
                </button>
                {aberta === qid && (
                  <div className="border-t border-slate-200 p-3 dark:border-slate-800">
                    <CabecalhoQuestao q={q} />
                    <p className="texto-pre">{q.enunciado}</p>
                    <Explicacao q={q} marcada={marcada} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Cartao>
    </div>
  );
}
