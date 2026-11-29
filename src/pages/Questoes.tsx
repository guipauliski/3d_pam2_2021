import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { QuestaoPratica, rotuloDispositivo } from '../components/QuestaoCard';
import { Botao, Cartao, Rotulo, Titulo, Vazio, campo } from '../components/ui';
import { edital, materiaPorId, topicoPorId, topicosDaMateria } from '../lib/edital';
import { embaralhar } from '../lib/simulado';
import { useBanco, useStore } from '../store/store';

type Modo = 'materia' | 'topico' | 'artigo' | 'aleatorio' | 'erradas' | 'nao_respondidas';
const MODOS: { id: Modo; rotulo: string }[] = [
  { id: 'materia', rotulo: 'Por matéria' },
  { id: 'topico', rotulo: 'Por tópico' },
  { id: 'artigo', rotulo: 'Por artigo' },
  { id: 'aleatorio', rotulo: 'Aleatório' },
  { id: 'erradas', rotulo: 'Só as que errei' },
  { id: 'nao_respondidas', rotulo: 'Não respondidas' }
];

export default function Questoes() {
  const [params] = useSearchParams();
  const banco = useBanco();
  const tentativas = useStore((s) => s.tentativas);
  const responder = useStore((s) => s.responder);

  const topicoParam = params.get('topico') ?? '';
  const materiaParam = params.get('materia') ?? (topicoParam ? topicoPorId[topicoParam]?.materia ?? '' : '');
  const [modo, setModo] = useState<Modo>(topicoParam ? 'topico' : materiaParam ? 'materia' : 'aleatorio');
  const [materia, setMateria] = useState(materiaParam);
  const [topico, setTopico] = useState(topicoParam);
  const [artigo, setArtigo] = useState('');
  const [quantidade, setQuantidade] = useState(10);
  const [fila, setFila] = useState<string[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [acertosSessao, setAcertosSessao] = useState(0);

  const dispositivosNoBanco = useMemo(
    () => [...new Set(banco.flatMap((q) => q.dispositivos ?? []))].sort(),
    [banco]
  );

  const filtradas = useMemo(() => {
    return banco.filter((q) => {
      const t = tentativas[q.id];
      switch (modo) {
        case 'materia': return !materia || q.materia === materia;
        case 'topico': return q.topico === topico;
        case 'artigo': return (q.dispositivos ?? []).includes(artigo);
        case 'erradas': return !!t?.length && !t[t.length - 1].correta;
        case 'nao_respondidas': return !t?.length && (!materia || q.materia === materia);
        default: return !materia || q.materia === materia;
      }
    });
  }, [banco, tentativas, modo, materia, topico, artigo]);

  const iniciar = () => {
    setFila(embaralhar(filtradas.map((q) => q.id)).slice(0, quantidade));
    setIdx(0);
    setAcertosSessao(0);
  };

  if (fila) {
    const q = banco.find((x) => x.id === fila[idx]);
    const fim = idx >= fila.length || !q;
    return (
      <div>
        <Titulo sub={fim ? undefined : `Questão ${idx + 1} de ${fila.length} · ${acertosSessao} acerto(s)`}>Resolvendo questões</Titulo>
        {fim ? (
          <Cartao>
            <p className="text-lg font-semibold">Fim da sessão: {acertosSessao}/{fila.length} acertos.</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">As erradas foram para o caderno de erros e viraram flashcards.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Botao onClick={iniciar}>Nova rodada com o mesmo filtro</Botao>
              <Botao variante="secundario" onClick={() => setFila(null)}>Voltar aos filtros</Botao>
            </div>
          </Cartao>
        ) : (
          <Cartao>
            <QuestaoPratica
              key={q.id + idx}
              q={q}
              onResponder={(l) => { if (responder(q, l)) setAcertosSessao((n) => n + 1); }}
              rodape={<Botao className="mt-4 w-full" onClick={() => setIdx(idx + 1)}>{idx + 1 < fila.length ? 'Próxima questão →' : 'Ver resultado'}</Botao>}
            />
          </Cartao>
        )}
        <button className="mt-4 text-sm text-slate-500 underline" onClick={() => setFila(null)}>Encerrar sessão</button>
      </div>
    );
  }

  const materiasComQuestoes = edital.materias.filter((m) => banco.some((q) => q.materia === m.id));

  return (
    <div className="space-y-4">
      <Titulo sub={`${banco.length} questões no banco · ${Object.keys(tentativas).length} já respondidas`}>Banco de questões</Titulo>

      <Cartao titulo="Como você quer treinar?">
        <div className="grid grid-cols-2 gap-2">
          {MODOS.map((m) => (
            <button key={m.id} onClick={() => setModo(m.id)}
              className={`min-h-[44px] rounded-xl border px-3 text-sm font-medium ${modo === m.id ? 'border-blue-700 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-200' : 'border-slate-200 dark:border-slate-700'}`}>
              {m.rotulo}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {['materia', 'aleatorio', 'nao_respondidas', 'topico'].includes(modo) && (
            <Rotulo texto="Matéria">
              <select className={campo} value={materia} onChange={(e) => { setMateria(e.target.value); setTopico(''); }}>
                <option value="">{modo === 'topico' ? 'Escolha…' : 'Todas'}</option>
                {edital.materias.map((m) => <option key={m.id} value={m.id}>Bloco {m.bloco} – {m.nome}</option>)}
              </select>
            </Rotulo>
          )}
          {modo === 'topico' && materia && (
            <Rotulo texto="Tópico">
              <select className={campo} value={topico} onChange={(e) => setTopico(e.target.value)}>
                <option value="">Escolha…</option>
                {topicosDaMateria(materia).map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </Rotulo>
          )}
          {modo === 'artigo' && (
            <Rotulo texto="Artigo">
              <select className={campo} value={artigo} onChange={(e) => setArtigo(e.target.value)}>
                <option value="">Escolha…</option>
                {dispositivosNoBanco.map((d) => <option key={d} value={d}>{rotuloDispositivo(d)}</option>)}
              </select>
            </Rotulo>
          )}
          <Rotulo texto="Quantidade">
            <select className={campo} value={quantidade} onChange={(e) => setQuantidade(Number(e.target.value))}>
              {[5, 10, 20, 40, 100].map((n) => <option key={n} value={n}>{n} questões</option>)}
            </select>
          </Rotulo>
        </div>

        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">{filtradas.length} questão(ões) disponível(is) com esse filtro.</p>
        <Botao className="mt-3 w-full" disabled={!filtradas.length} onClick={iniciar}>Começar</Botao>
      </Cartao>

      {banco.length < 30 && (
        <Vazio>
          O banco ainda é pequeno (só o lote de exemplo). Importe mais questões em JSON ou CSV em{' '}
          <Link to="/config" className="font-medium text-blue-800 underline dark:text-blue-300">Configurações → Importar questões</Link>.
        </Vazio>
      )}

      <Cartao titulo="Questões por matéria">
        <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
          {materiasComQuestoes.map((m) => {
            const qs = banco.filter((q) => q.materia === m.id);
            const resp = qs.filter((q) => tentativas[q.id]?.length);
            const ok = resp.filter((q) => tentativas[q.id].at(-1)!.correta);
            return (
              <li key={m.id} className="flex justify-between py-2">
                <span>{materiaPorId[m.id].nome}</span>
                <span className="text-slate-500">{qs.length} q. · {resp.length ? `${Math.round((ok.length / resp.length) * 100)}% acerto` : 'não iniciada'}</span>
              </li>
            );
          })}
        </ul>
      </Cartao>
    </div>
  );
}
