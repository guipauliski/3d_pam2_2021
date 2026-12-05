// Exibição de uma questão no formato de correção pedido:
// 1) antes de responder: só enunciado + alternativas (sem dica de resposta);
// 2) depois de responder (acertando OU errando): explicação completa, com cada alternativa
//    na íntegra, o dispositivo legal logo abaixo e o comentário de por que está certa/errada.
import { useState } from 'react';
import { leiPorId, nomeMateria, rotuloArtigo, todosDispositivos, topicoPorId } from '../lib/edital';
import { ARMADILHAS, LETRAS, TIPOS_QUESTAO, type Letra, type Questao } from '../lib/types';
import { Botao, Selo, cx } from './ui';

const dispMap = new Map(todosDispositivos.map((d) => [d.id, d]));

export function rotuloDispositivo(id: string): string {
  const d = dispMap.get(id);
  if (d) return `${leiPorId[d.lei]?.sigla ?? d.lei}, ${d.rotulo}`;
  const [lei, ref] = id.split(':');
  return `${leiPorId[lei]?.sigla ?? lei}, ${rotuloArtigo(ref ?? '')}`;
}

export function CabecalhoQuestao({ q }: { q: Questao }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5">
      <Selo tom="azul">{nomeMateria(q.materia)}</Selo>
      {q.topico && topicoPorId[q.topico] && <Selo>{topicoPorId[q.topico].nome}</Selo>}
      <Selo tom={q.exemplo || /exemplo/i.test(q.origem) ? 'amarelo' : /real/i.test(q.origem) ? 'verde' : 'roxo'}>{q.origem}</Selo>
      {q.dificuldade && <Selo>{{ facil: 'fácil', media: 'média', dificil: 'difícil' }[q.dificuldade]}</Selo>}
      {q.tipo && <Selo tom="verde">{TIPOS_QUESTAO.find((t) => t.id === q.tipo)?.rotulo}</Selo>}
    </div>
  );
}

/** Explicação completa – mostrada SEMPRE após a resposta, acertando ou errando. */
export function Explicacao({ q, marcada }: { q: Questao; marcada?: Letra }) {
  const acertou = marcada === q.gabarito;
  return (
    <div className="mt-4 space-y-4">
      <div className={cx('rounded-xl p-3 font-semibold', marcada === undefined
        ? 'bg-slate-100 dark:bg-slate-800'
        : acertou ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200' : 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200')}>
        {marcada === undefined ? `Em branco. Gabarito: ${q.gabarito}` : acertou ? `✓ Você acertou! Gabarito: ${q.gabarito}` : `✗ Você marcou ${marcada}. Gabarito: ${q.gabarito}`}
      </div>

      {q.armadilha && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
          🪤 Armadilha da banca: <b>{ARMADILHAS.find((a) => a.id === q.armadilha)?.rotulo}</b>
        </p>
      )}

      {q.explicacao_conceito && (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">O conceito</h3>
          <p className="texto-pre mt-1">{q.explicacao_conceito}</p>
        </div>
      )}
      {q.explicacao_raciocinio && (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">O raciocínio</h3>
          <p className="texto-pre mt-1">{q.explicacao_raciocinio}</p>
        </div>
      )}

      <div>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Alternativa por alternativa</h3>
        <ol className="space-y-3">
          {LETRAS.map((l) => {
            const certa = l === q.gabarito;
            const f = q.fundamento_por_alternativa?.[l];
            return (
              <li key={l} className={cx('rounded-xl border p-3',
                certa ? 'border-emerald-400 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30'
                  : l === marcada ? 'border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/30' : 'border-slate-200 dark:border-slate-800')}>
                <p className="font-medium">
                  <span className={cx('mr-1 font-bold', certa ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400')}>{l}) {certa ? 'CERTA' : 'ERRADA'}</span>
                  {l === marcada && <span className="text-xs text-slate-500"> (sua resposta)</span>}
                </p>
                <p className="texto-pre mt-1">{q.alternativas[l]}</p>
                {f?.texto_legal && (
                  <blockquote className="texto-pre mt-2 border-l-4 border-blue-700 bg-white/70 py-1 pl-3 text-sm italic text-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                    {f.texto_legal}
                  </blockquote>
                )}
                {f?.comentario && <p className="mt-2 text-sm"><b>Por quê:</b> {f.comentario}</p>}
              </li>
            );
          })}
        </ol>
      </div>

      {q.dispositivos && q.dispositivos.length > 0 && (
        <p className="text-sm text-slate-600 dark:text-slate-400">Dispositivos: {q.dispositivos.map(rotuloDispositivo).join(' · ')}</p>
      )}
      {(q.exemplo || /exemplo|estilo/i.test(q.origem)) && (
        <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Questão autoral ({q.origem}). Confira os trechos de lei com o texto oficial colado na aba Lei seca.
        </p>
      )}
    </div>
  );
}

export function QuestaoPratica({ q, onResponder, rodape }: { q: Questao; onResponder: (l: Letra) => void; rodape?: React.ReactNode }) {
  const [selecionada, setSelecionada] = useState<Letra>();
  const [respondida, setRespondida] = useState<Letra>();

  return (
    <div>
      <CabecalhoQuestao q={q} />
      <p className="texto-pre text-[17px] leading-relaxed">{q.enunciado}</p>
      <ul className="mt-4 space-y-2">
        {LETRAS.map((l) => (
          <li key={l}>
            <button
              disabled={respondida !== undefined}
              onClick={() => setSelecionada(l)}
              className={cx('flex w-full gap-3 rounded-xl border p-3 text-left transition',
                respondida !== undefined
                  ? l === q.gabarito ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30' : l === respondida ? 'border-red-400 bg-red-50 dark:bg-red-950/30' : 'border-slate-200 opacity-70 dark:border-slate-800'
                  : selecionada === l ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-600/30 dark:bg-blue-950/40' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900')}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-current text-sm font-bold">{l}</span>
              <span className="texto-pre">{q.alternativas[l]}</span>
            </button>
          </li>
        ))}
      </ul>
      {respondida === undefined ? (
        <Botao className="mt-4 w-full" disabled={!selecionada} onClick={() => { setRespondida(selecionada); onResponder(selecionada!); }}>
          Responder
        </Botao>
      ) : (
        <>
          <Explicacao q={q} marcada={respondida} />
          {rodape}
        </>
      )}
    </div>
  );
}
