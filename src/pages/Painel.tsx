import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SessaoItem } from '../components/SessaoItem';
import { Barra, Botao, COR_FUNDO, Cartao, LinkBotao, Selo, pct } from '../components/ui';
import { progressoChecklist } from '../lib/checklist';
import { CONTEUDO } from '../lib/prioridade';
import { calcularSequencia, diferencaDias, formatarData, hoje, inicioSemana, somarDias } from '../lib/datas';
import { edital, materiaPorId } from '../lib/edital';
import { campeoes, nomeCurto, totalFaixa } from '../lib/incidencia';
import { alertasEliminatorios, progressoPorBloco, progressoPorMateria, somar } from '../lib/progresso';
import { vencidos } from '../lib/sm2';
import { useStore } from '../store/store';

export default function Painel() {
  const plano = useStore((s) => s.plano);
  const artigos = useStore((s) => s.artigos);
  const simulados = useStore((s) => s.simulados);
  const tentativas = useStore((s) => s.tentativas);
  const flashcards = useStore((s) => s.flashcards);
  const diasEstudados = useStore((s) => s.diasEstudados);
  const marcarDia = useStore((s) => s.marcarDia);
  const redacoes = useStore((s) => s.redacoes);
  const metaDisc = useStore((s) => s.configDiscursiva.metaSemanal);
  const checklist = useStore((s) => s.checklistVunesp);
  const fases = useStore((s) => s.fases);
  const [verMaterias, setVerMaterias] = useState(false);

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
  const seg = inicioSemana(h);
  const discSemana = redacoes.filter((r) => r.data >= seg && r.data <= somarDias(seg, 6)).length;
  const ck = progressoChecklist(checklist);
  const obrig = CONTEUDO.filter((c) => c.nivel === 3);
  const obrigFeitos = obrig.filter((c) => artigos[c.d.id] && artigos[c.d.id].status !== 'nao_lido').length;
  const obrigDominados = obrig.filter((c) => artigos[c.d.id]?.status === 'dominado').length;
  const faseAtual = fases.find((f) => f.id !== 'discursiva' && h >= f.inicio && h <= f.fim);
  const cj = edital.concurso.minhaCJ;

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

      <div role="note" className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
        <b>⚖️ Fique de olho em alterações legislativas até março:</b> o Anexo VIII admite lei posterior ao edital.
      </div>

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
            {faseAtual && <p className="mb-1 text-xs font-medium uppercase tracking-wide text-blue-800 dark:text-blue-300">Fase: {faseAtual.nome}</p>}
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

      <div className="grid grid-cols-2 gap-3">
        <Link to="/discursiva" className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-2xl font-bold">{discSemana}/{metaDisc} {discSemana >= metaDisc ? '✓' : ''}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">discursivas nesta semana</p>
          <Barra valor={pct(Math.min(discSemana, metaDisc), metaDisc)} className="mt-2" cor={discSemana >= metaDisc ? 'bg-emerald-600' : undefined} />
        </Link>
        <Link to="/checklist" className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-2xl font-bold">{ck.feitos}/{ck.total}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">checklist VUNESP</p>
          <Barra valor={pct(ck.feitos, ck.total)} className="mt-2" />
        </Link>
      </div>

      <Link to="/obrigatorio" className="block rounded-2xl border-2 border-red-600/70 bg-white p-4 dark:bg-slate-900">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-semibold">🎯 Conteúdo obrigatório</p>
          <p className="text-sm font-semibold">{obrigFeitos}/{obrig.length}</p>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">Artigos com maior chance de cair · {obrigDominados} dominados</p>
        <Barra valor={pct(obrigFeitos, obrig.length)} className="mt-2" cor="bg-red-600" />
      </Link>

      <Cartao titulo="Campeões de incidência" acao={<Link to="/lei-seca" className="text-sm font-medium text-blue-800 dark:text-blue-300">Mapa</Link>}>
        <ol className="space-y-2">
          {campeoes(3).map((f, i) => (
            <li key={f.id} className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">{i + 1}</span>
              <span className="min-w-0 flex-1 text-sm leading-snug">{nomeCurto(f)}</span>
              <span className="shrink-0 text-sm font-semibold">{totalFaixa(f)} q.</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-slate-500">Questões somadas nas provas de 2023 e 2024 (Raio-X do Edital).</p>
      </Cartao>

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

      <Cartao titulo="Minha vaga" acao={<Selo tom="roxo">{cj.situacao}</Selo>}>
        <p className="font-semibold">{cj.nome}</p>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{edital.concurso.circunscricao}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800"><p className="text-xl font-bold">{cj.barreiraDiscursiva}</p><p className="text-[11px] text-slate-500">discursivas corrigidas</p></div>
          <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800"><p className="text-xl font-bold">Objetiva</p><p className="text-[11px] text-slate-500">decide a classificação</p></div>
        </div>
        <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{cj.resumo}</p>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
          Mínimos: <b>≥ 8/15 em Português</b>, <b>≥ 20/40 em Específicos</b> e nota ≥ 5. Desempate: acertos no Bloco II e em Português.
        </p>
      </Cartao>
    </div>
  );
}
