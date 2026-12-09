import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SessaoItem } from '../components/SessaoItem';
import { Barra, Botao, COR_FUNDO, Cartao, LinkBotao, Selo, pct } from '../components/ui';
import { calcularSequencia, diferencaDias, formatarData, hoje } from '../lib/datas';
import { edital, materiaPorId } from '../lib/edital';
import { ROTULO_ACAO, linkDaAcao, proximosPassos } from '../lib/dominio';
import { alertasEliminatorios, progressoPorBloco, progressoPorMateria, somar } from '../lib/progresso';
import { vencidos } from '../lib/sm2';
import { useStore } from '../store/store';
import { useTrilha } from './Trilha';

export default function Painel() {
  const plano = useStore((s) => s.plano);
  const artigos = useStore((s) => s.artigos);
  const simulados = useStore((s) => s.simulados);
  const tentativas = useStore((s) => s.tentativas);
  const flashcards = useStore((s) => s.flashcards);
  const diasEstudados = useStore((s) => s.diasEstudados);
  const marcarDia = useStore((s) => s.marcarDia);
  const [verMaterias, setVerMaterias] = useState(false);
  const passo = proximosPassos(useTrilha(), 1)[0];

  const h = hoje();
  const prova = edital.concurso.dataProva;
  const faltam = diferencaDias(h, prova);
  const diaHoje = plano.find((d) => d.data === h);
  const proximo = !diaHoje ? plano.find((d) => d.data > h) : undefined;
  const atrasados = plano.filter((d) => d.data < h && !d.feito && d.tipo !== 'folga').length;

  const progresso = useMemo(() => progressoPorMateria(plano, artigos), [plano, artigos]);
  const total = somar(progresso);
  const blocos = progressoPorBloco(progresso);
  const alertas = alertasEliminatorios(simulados);
  const sequencia = calcularSequencia(diasEstudados, h);
  const respondidas = Object.values(tentativas);
  const acertos = respondidas.filter((t) => t[t.length - 1]?.correta).length;
  const cartoesHoje = vencidos(flashcards, h).length;
  const diasFeitos = plano.filter((d) => d.feito).length;

  return (
    <div className="space-y-4">
      <header className="rounded-2xl bg-gradient-to-br from-blue-900 to-blue-700 p-5 text-white shadow">
        <p className="text-sm text-blue-100">Oficial de Justiça · TJSP · VUNESP</p>
        {faltam > 0 ? (
          <>
            <p className="mt-1 text-4xl font-bold">{faltam} <span className="text-xl font-semibold">dias</span></p>
            <p className="text-sm text-blue-100">até a prova – {formatarData(prova)} (tarde)</p>
          </>
        ) : faltam === 0 ? (
          <p className="mt-1 text-3xl font-bold">É hoje! Boa prova 💪</p>
        ) : (
          <p className="mt-1 text-2xl font-bold">Prova realizada em {formatarData(prova, false)}</p>
        )}
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/10 p-2"><p className="text-xl font-bold">{sequencia}🔥</p><p className="text-[11px] text-blue-100">dias seguidos</p></div>
          <div className="rounded-xl bg-white/10 p-2"><p className="text-xl font-bold">{pct(total.cobertos, total.topicos)}%</p><p className="text-[11px] text-blue-100">edital estudado</p></div>
          <div className="rounded-xl bg-white/10 p-2"><p className="text-xl font-bold">{diasFeitos}</p><p className="text-[11px] text-blue-100">dias concluídos</p></div>
        </div>
      </header>

      {alertas.length > 0 && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <p className="font-semibold">⚠️ Atenção aos blocos eliminatórios</p>
          <ul className="mt-1 list-disc pl-5">{alertas.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      )}

      <Cartao
        titulo={diaHoje ? <>Hoje eu estudo <span className="font-normal text-slate-500">· {formatarData(h)}</span></> : 'Hoje eu estudo'}
        acao={diaHoje && <Link to={`/cronograma/${h}`} className="text-sm font-medium text-blue-800 dark:text-blue-300">Detalhes</Link>}
      >
        {diaHoje ? (
          <>
            <p className="mb-3 font-semibold">{diaHoje.titulo}</p>
            <ul className="space-y-2">{diaHoje.sessoes.map((s) => <SessaoItem key={s.id} dia={diaHoje} s={s} />)}</ul>
            <div className="mt-3 flex gap-2">
              {diaHoje.feito ? (
                <Botao variante="secundario" className="flex-1" onClick={() => marcarDia(h, false)}>✓ Dia concluído (desfazer)</Botao>
              ) : (
                <Botao variante="sucesso" className="flex-1" onClick={() => marcarDia(h, true)}>Marcar dia como feito</Botao>
              )}
            </div>
          </>
        ) : proximo ? (
          <div className="text-sm">
            <p>O cronograma começa em <b>{formatarData(proximo.data)}</b>.</p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">Primeiro dia: {proximo.titulo}</p>
            <LinkBotao to={`/cronograma/${proximo.data}`} variante="secundario" className="mt-3">Ver o primeiro dia</LinkBotao>
          </div>
        ) : (
          <p className="text-sm">Não há estudo programado para hoje.</p>
        )}
        {atrasados > 0 && (
          <p className="mt-3 text-sm text-amber-700 dark:text-amber-400">
            {atrasados} dia(s) anterior(es) sem marcar. <Link to="/cronograma" className="underline">Ver no cronograma</Link> (você pode adiar e remanejar).
          </p>
        )}
      </Cartao>

      {passo && (
        <Link to={linkDaAcao(passo, plano)} className="block rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/30">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-800 dark:text-blue-300">🧭 Próximo passo na trilha</p>
          <p className="mt-1 font-semibold leading-snug">{passo.topico.nome}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">{materiaPorId[passo.topico.materia]?.nome} · domínio {passo.pontuacao}/100 · {ROTULO_ACAO[passo.acao]} →</p>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Link to="/revisao" className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-2xl font-bold">{cartoesHoje}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">flashcards para hoje</p>
        </Link>
        <Link to="/questoes" className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-2xl font-bold">{respondidas.length ? `${pct(acertos, respondidas.length)}%` : '–'}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">acerto ({respondidas.length} questões)</p>
        </Link>
      </div>

      <Cartao titulo="Progresso no edital" acao={<Selo tom="azul">Lei seca: {pct(total.lidos, total.artigos)}%</Selo>}>
        <div className="space-y-3">
          {blocos.map((b) => (
            <div key={b.bloco.id}>
              <div className="mb-1 flex justify-between text-sm">
                <span>Bloco {b.bloco.id} – {b.bloco.nome} <span className="text-slate-500">({b.bloco.questoes} q.)</span></span>
                <span className="font-semibold">{pct(b.cobertos, b.topicos)}%</span>
              </div>
              <Barra valor={pct(b.cobertos, b.topicos)} />
            </div>
          ))}
        </div>
        <button className="mt-3 text-sm font-medium text-blue-800 dark:text-blue-300" onClick={() => setVerMaterias(!verMaterias)}>
          {verMaterias ? 'Ocultar matérias' : 'Ver por matéria'}
        </button>
        {verMaterias && (
          <ul className="mt-3 space-y-3">
            {progresso.map((p) => {
              const m = materiaPorId[p.materia];
              return (
                <li key={p.materia}>
                  <div className="mb-1 flex justify-between gap-2 text-sm">
                    <span className="truncate">{m.nome}</span>
                    <span className="shrink-0 text-slate-500">{p.cobertos}/{p.topicos} tópicos{p.artigos ? ` · ${pct(p.lidos, p.artigos)}% lei` : ''}</span>
                  </div>
                  <Barra valor={pct(p.cobertos, p.topicos)} cor={COR_FUNDO[m.cor]} />
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-xs text-slate-500">"Edital estudado" = tópicos com sessão concluída no cronograma. "Lei seca" = artigos marcados como lidos, revisados ou dominados.</p>
      </Cartao>

      <Cartao titulo="Minha vaga">
        <p className="text-sm text-slate-700 dark:text-slate-300">{edital.concurso.circunscricao}</p>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
          Meta: <b>≥ 8/15 em Português</b>, <b>≥ 20/40 em Específicos</b>, nota ≥ 5 – e ficar entre os primeiros para ter a discursiva corrigida.
        </p>
      </Cartao>
    </div>
  );
}
