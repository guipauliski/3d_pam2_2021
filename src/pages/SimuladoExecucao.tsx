import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CabecalhoQuestao } from '../components/QuestaoCard';
import { Botao, Cartao, Titulo, cx } from '../components/ui';
import { formatarDuracao, hoje } from '../lib/datas';
import { corrigirSimulado } from '../lib/simulado';
import { LETRAS } from '../lib/types';
import { useBanco, useStore } from '../store/store';

export default function SimuladoExecucao() {
  const sim = useStore((s) => s.simuladoAtual);
  const atualizar = useStore((s) => s.atualizarSimulado);
  const finalizar = useStore((s) => s.finalizarSimulado);
  const banco = useBanco();
  const navegar = useNavigate();
  const [agora, setAgora] = useState(Date.now());
  const [verGrade, setVerGrade] = useState(false);

  const questoes = useMemo(() => {
    const mapa = new Map(banco.map((q) => [q.id, q]));
    return (sim?.questoes ?? []).map((id) => mapa.get(id)).filter((q): q is NonNullable<typeof q> => Boolean(q));
  }, [banco, sim?.questoes]);

  const encerrar = useCallback(() => {
    const s = useStore.getState().simuladoAtual;
    if (!s) return;
    const c = corrigirSimulado(questoes, s.respostas);
    const r = {
      id: s.id, data: hoje(), tipo: s.tipo, nome: s.nome, questoes: questoes.map((q) => q.id), respostas: s.respostas,
      duracaoSeg: Math.round((Date.now() - s.inicio) / 1000), ...c
    };
    finalizar(r);
    navegar(`/simulados/resultado/${s.id}`, { replace: true });
  }, [questoes, finalizar, navegar]);

  const decorrido = sim ? Math.floor((agora - sim.inicio) / 1000) : 0;
  const restante = sim ? Math.max(0, sim.duracaoMaxSeg - decorrido) : 0;
  const horaDiscursiva = sim?.marcoDiscursivaSeg !== undefined && decorrido >= sim.marcoDiscursivaSeg;

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (sim && restante === 0) {
      alert('Tempo esgotado! O simulado será corrigido.');
      encerrar();
    }
  }, [restante, sim, encerrar]);

  if (!sim) {
    return (
      <div>
        <Titulo voltar="/simulados">Nenhum simulado em andamento</Titulo>
      </div>
    );
  }

  const i = Math.min(sim.atual, questoes.length - 1);
  const q = questoes[i];
  const respondidas = Object.values(sim.respostas).filter(Boolean).length;
  if (!q) return <Titulo voltar="/simulados">As questões deste simulado não estão mais no banco.</Titulo>;

  return (
    <div className="space-y-3">
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/95 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="text-sm">
          <p className="font-semibold">Questão {i + 1}/{questoes.length}</p>
          <p className="text-xs text-slate-500">{respondidas} respondidas</p>
        </div>
        <p className={cx('font-mono text-xl font-bold tabular-nums', restante < 600 && 'text-red-600')}>⏱ {formatarDuracao(restante)}</p>
        <button className="rounded-lg bg-slate-200 px-3 py-2 text-sm dark:bg-slate-800" onClick={() => setVerGrade(!verGrade)}>Grade</button>
      </div>

      {sim.marcoDiscursivaSeg !== undefined && (
        <p className={cx('rounded-xl p-2 text-center text-sm', horaDiscursiva ? 'bg-amber-100 font-semibold text-amber-950 dark:bg-amber-950 dark:text-amber-100' : 'text-slate-500')}>
          {horaDiscursiva
            ? `⏰ Passou de ${formatarDuracao(sim.marcoDiscursivaSeg)}: hora de passar para a discursiva (marque o que faltar e finalize).`
            : `Objetiva até ${formatarDuracao(sim.marcoDiscursivaSeg)} · o resto do tempo é da discursiva.`}
        </p>
      )}

      {verGrade && (
        <Cartao>
          <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-10">
            {questoes.map((x, n) => (
              <button key={x.id} onClick={() => { atualizar({ atual: n }); setVerGrade(false); }}
                className={cx('h-10 rounded-lg text-sm font-medium', n === i ? 'ring-2 ring-blue-600' : '', sim.respostas[x.id] ? 'bg-blue-700 text-white' : 'bg-slate-200 dark:bg-slate-800')}>
                {n + 1}
              </button>
            ))}
          </div>
        </Cartao>
      )}

      <Cartao>
        <CabecalhoQuestao q={q} />
        <p className="texto-pre text-[17px] leading-relaxed">{q.enunciado}</p>
        <ul className="mt-4 space-y-2">
          {LETRAS.map((l) => (
            <li key={l}>
              <button
                onClick={() => atualizar({ respostas: { ...sim.respostas, [q.id]: sim.respostas[q.id] === l ? undefined : l } })}
                className={cx('flex w-full gap-3 rounded-xl border p-3 text-left',
                  sim.respostas[q.id] === l ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-600/30 dark:bg-blue-950/40' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900')}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-current text-sm font-bold">{l}</span>
                <span className="texto-pre">{q.alternativas[l]}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-slate-500">No simulado a correção aparece só no final. Toque de novo na alternativa para desmarcar.</p>
      </Cartao>

      <div className="grid grid-cols-2 gap-2">
        <Botao variante="secundario" disabled={i === 0} onClick={() => atualizar({ atual: i - 1 })}>← Anterior</Botao>
        <Botao variante="secundario" disabled={i >= questoes.length - 1} onClick={() => atualizar({ atual: i + 1 })}>Próxima →</Botao>
      </div>
      <Botao variante="sucesso" className="w-full"
        onClick={() => confirm(`Finalizar e corrigir? ${questoes.length - respondidas} questão(ões) em branco.`) && encerrar()}>
        Finalizar e corrigir
      </Botao>
    </div>
  );
}
