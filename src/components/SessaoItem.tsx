// Uma sessão de estudo (bloco de até 40 min) com check, link de vídeo e atalhos.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { materiaPorId, topicoPorId } from '../lib/edital';
import type { DiaPlano, Sessao } from '../lib/types';
import { useStore } from '../store/store';
import { COR_FUNDO, campo, cx } from './ui';

const ROTULO_TIPO: Record<Sessao['tipo'], string> = {
  teoria: 'Teoria', lei_seca: 'Lei seca', revisao: 'Revisão', simulado: 'Simulado',
  discursiva: 'Discursiva', flashcards: 'Flashcards', questoes: 'Questões'
};

function atalho(s: Sessao): { to: string; rotulo: string } | undefined {
  const t = s.topico ? topicoPorId[s.topico] : undefined;
  if ((s.tipo === 'lei_seca' || s.tipo === 'revisao') && t?.lei) return { to: `/lei-seca/${t.lei}?topico=${t.id}`, rotulo: 'Abrir lei seca' };
  if (s.tipo === 'simulado') return { to: '/simulados', rotulo: 'Ir para simulados' };
  if (s.tipo === 'discursiva') return { to: '/discursiva', rotulo: 'Treinar discursiva' };
  if (s.tipo === 'flashcards') return { to: '/revisao', rotulo: 'Abrir revisão' };
  if (s.tipo === 'questoes') return { to: s.materia ? `/questoes?materia=${s.materia}` : '/simulados', rotulo: 'Resolver questões' };
  if (s.topico) return { to: `/questoes?topico=${s.topico}`, rotulo: 'Questões do tópico' };
  return undefined;
}

export function SessaoItem({ dia, s, editavel = false }: { dia: DiaPlano; s: Sessao; editavel?: boolean }) {
  const atualizarSessao = useStore((x) => x.atualizarSessao);
  const [editando, setEditando] = useState(false);
  const [link, setLink] = useState(s.videoUrl ?? '');
  useEffect(() => setLink(s.videoUrl ?? ''), [s.videoUrl, s.id]);
  const feita = dia.feito || s.feita;
  const cor = s.materia ? COR_FUNDO[materiaPorId[s.materia]?.cor] : COR_FUNDO.slate;
  const at = atalho(s);
  const linkValido = /^https?:\/\//i.test(s.videoUrl ?? '');

  return (
    <li className={cx('rounded-xl border p-3 dark:border-slate-800', feita ? 'border-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/20' : 'border-slate-200')}>
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          aria-label="Sessão concluída"
          checked={!!feita}
          disabled={dia.feito}
          onChange={(e) => atualizarSessao(dia.data, s.id, { feita: e.target.checked })}
          className="mt-1 h-6 w-6 shrink-0 accent-emerald-600"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className={cx('h-2.5 w-2.5 rounded-full', cor)} />
            <span>{ROTULO_TIPO[s.tipo]}</span>
            {s.minutos > 0 && <span>· {s.minutos} min</span>}
            {s.topico && topicoPorId[s.topico]?.prioridade && <span className="font-semibold text-amber-700 dark:text-amber-400">· prioridade</span>}
          </div>
          {editando ? (
            <div className="mt-2 space-y-2">
              <input className={campo} value={s.titulo} onChange={(e) => atualizarSessao(dia.data, s.id, { titulo: e.target.value })} />
              <textarea className={campo} rows={3} value={s.descricao} onChange={(e) => atualizarSessao(dia.data, s.id, { descricao: e.target.value })} />
            </div>
          ) : (
            <>
              <p className={cx('font-medium leading-snug', feita && 'line-through decoration-emerald-600/50')}>{s.titulo}</p>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{s.descricao}</p>
            </>
          )}

          {(s.tipo === 'teoria' || s.tipo === 'revisao' || editavel) && (
            <div className="mt-2 flex gap-2">
              <input
                className={cx(campo, 'py-1.5 text-sm')}
                placeholder="Cole aqui o link da videoaula"
                inputMode="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                onBlur={() => link !== (s.videoUrl ?? '') && atualizarSessao(dia.data, s.id, { videoUrl: link.trim() || undefined })}
              />
              {linkValido && (
                <a href={s.videoUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-[40px] shrink-0 items-center rounded-xl bg-red-600 px-3 text-sm font-medium text-white">▶ Ver</a>
              )}
            </div>
          )}

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {at && <Link to={at.to} className="font-medium text-blue-800 dark:text-blue-300">{at.rotulo} →</Link>}
            {editavel && (
              <button className="text-slate-500 underline-offset-2 hover:underline" onClick={() => setEditando(!editando)}>
                {editando ? 'Concluir edição' : 'Editar tópico'}
              </button>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
