import { useMemo, useState } from 'react';
import { confirmar } from '../components/Dialogo';
import { Link } from 'react-router-dom';
import { CabecalhoQuestao, Explicacao } from '../components/QuestaoCard';
import { Abas, Botao, Cartao, LinkBotao, Rotulo, Selo, Titulo, Vazio, campo, cx } from '../components/ui';
import { formatarCurta, formatarData, hoje } from '../lib/datas';
import { edital, nomeMateria, topicoPorId } from '../lib/edital';
import { BOTOES_REVISAO, vencidos } from '../lib/sm2';
import { useBanco, useStore } from '../store/store';

type Aba = 'estudar' | 'cartoes' | 'erros' | 'anotacoes';

export default function Revisao() {
  const [aba, setAba] = useState<Aba>('estudar');
  return (
    <div>
      <Titulo sub="Repetição espaçada (SM-2), caderno de erros automático e suas anotações.">Revisão</Titulo>
      <Abas<Aba> atual={aba} onChange={setAba} abas={[
        { id: 'estudar', rotulo: 'Flashcards' }, { id: 'cartoes', rotulo: 'Cartões' },
        { id: 'erros', rotulo: 'Caderno de erros' }, { id: 'anotacoes', rotulo: 'Anotações' }
      ]} />
      {aba === 'estudar' && <Estudar />}
      {aba === 'cartoes' && <Cartoes />}
      {aba === 'erros' && <CadernoErros />}
      {aba === 'anotacoes' && <Anotacoes />}
    </div>
  );
}

function Estudar() {
  const flashcards = useStore((s) => s.flashcards);
  const revisar = useStore((s) => s.revisarFlashcard);
  const [virado, setVirado] = useState(false);
  const fila = vencidos(flashcards, hoje());
  const c = fila[0];

  if (!flashcards.length) return <Vazio>Você ainda não tem flashcards. Eles são criados automaticamente quando você erra uma questão, ou na Lei seca (botão "Criar flashcard"), em Atualidades e na aba Cartões.</Vazio>;
  if (!c) {
    const prox = [...flashcards].sort((a, b) => a.proxima.localeCompare(b.proxima))[0];
    return <Cartao><p className="text-center text-lg font-semibold">Tudo revisado por hoje! 🎉</p><p className="mt-1 text-center text-sm text-slate-500">Próxima revisão: {formatarData(prox.proxima)}</p></Cartao>;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600 dark:text-slate-400">{fila.length} cartão(ões) para hoje</p>
      <Cartao className="min-h-[260px]">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {c.materia && <Selo tom="azul">{nomeMateria(c.materia)}</Selo>}
          <Selo>{{ artigo: 'lei seca', questao: 'questão errada', noticia: 'atualidades', manual: 'manual' }[c.origem]}</Selo>
        </div>
        <p className="texto-pre text-[17px] font-medium leading-relaxed">{c.frente}</p>
        {virado ? (
          <div className="texto-pre mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">{c.verso}</div>
        ) : (
          <Botao variante="secundario" className="mt-6 w-full" onClick={() => setVirado(true)}>Mostrar resposta</Botao>
        )}
      </Cartao>
      {virado && (
        <div className="grid grid-cols-4 gap-2">
          {BOTOES_REVISAO.map((b) => (
            <button key={b.q} onClick={() => { revisar(c.id, b.q); setVirado(false); }}
              className={cx('flex min-h-[60px] flex-col items-center justify-center rounded-xl text-sm font-semibold text-white',
                { 1: 'bg-red-600', 3: 'bg-amber-600', 4: 'bg-blue-700', 5: 'bg-emerald-600' }[b.q as 1 | 3 | 4 | 5])}>
              {b.rotulo}<span className="text-[10px] font-normal opacity-90">{b.dica}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Cartoes() {
  const flashcards = useStore((s) => s.flashcards);
  const adicionar = useStore((s) => s.adicionarFlashcard);
  const remover = useStore((s) => s.removerFlashcard);
  const [frente, setFrente] = useState('');
  const [verso, setVerso] = useState('');
  const [materia, setMateria] = useState('');
  const [busca, setBusca] = useState('');
  const lista = flashcards.filter((c) => !busca || `${c.frente} ${c.verso}`.toLowerCase().includes(busca.toLowerCase()));

  return (
    <div className="space-y-4">
      <Cartao titulo="Novo flashcard">
        <div className="space-y-2">
          <Rotulo texto="Frente (pergunta)"><textarea className={campo} rows={2} value={frente} onChange={(e) => setFrente(e.target.value)} /></Rotulo>
          <Rotulo texto="Verso (resposta)"><textarea className={campo} rows={3} value={verso} onChange={(e) => setVerso(e.target.value)} /></Rotulo>
          <Rotulo texto="Matéria (opcional)">
            <select className={campo} value={materia} onChange={(e) => setMateria(e.target.value)}>
              <option value="">—</option>
              {edital.materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select>
          </Rotulo>
          <Botao className="w-full" disabled={!frente.trim() || !verso.trim()}
            onClick={() => { adicionar({ frente: frente.trim(), verso: verso.trim(), origem: 'manual', materia: materia || undefined }); setFrente(''); setVerso(''); }}>
            Adicionar
          </Botao>
        </div>
      </Cartao>
      <input className={campo} placeholder="Buscar nos cartões…" value={busca} onChange={(e) => setBusca(e.target.value)} />
      {lista.length ? (
        <ul className="space-y-2">
          {lista.map((c) => (
            <li key={c.id} className="rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="line-clamp-2 font-medium">{c.frente}</p>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                <span>Próxima: {formatarCurta(c.proxima)} · intervalo {c.intervalo}d · EF {c.ef.toFixed(2)}</span>
                <button className="text-red-600" onClick={async () => { if (await confirmar('Excluir este cartão?', true)) remover(c.id); }}>Excluir</button>
              </div>
            </li>
          ))}
        </ul>
      ) : <Vazio>Nenhum cartão.</Vazio>}
    </div>
  );
}

function CadernoErros() {
  const banco = useBanco();
  const tentativas = useStore((s) => s.tentativas);
  const [aberta, setAberta] = useState<string>();
  const erros = useMemo(() => banco
    .filter((q) => tentativas[q.id]?.some((t) => !t.correta))
    .map((q) => {
      const ts = tentativas[q.id];
      return { q, ultima: ts[ts.length - 1], vezesErrou: ts.filter((t) => !t.correta).length };
    })
    .sort((a, b) => b.ultima.data.localeCompare(a.ultima.data)), [banco, tentativas]);
  const pendentes = erros.filter((e) => !e.ultima.correta).length;

  if (!erros.length) return <Vazio>Nenhum erro registrado ainda. As questões que você errar aparecem aqui automaticamente.</Vazio>;
  return (
    <div className="space-y-3">
      <Cartao>
        <p className="text-sm">{pendentes} questão(ões) ainda erradas na última tentativa · {erros.length - pendentes} já recuperadas.</p>
        <LinkBotao to="/questoes" className="mt-3 w-full">Refazer as que errei (modo "Só as que errei")</LinkBotao>
      </Cartao>
      <ul className="space-y-2">
        {erros.map(({ q, ultima, vezesErrou }) => (
          <li key={q.id} className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <button className="w-full p-3 text-left" onClick={() => setAberta(aberta === q.id ? undefined : q.id)}>
              <div className="flex flex-wrap gap-1.5">
                <Selo tom="azul">{nomeMateria(q.materia)}</Selo>
                <Selo tom={ultima.correta ? 'verde' : 'vermelho'}>{ultima.correta ? 'recuperada' : 'ainda errando'}</Selo>
                <Selo>errou {vezesErrou}x</Selo>
              </div>
              <p className="mt-1 line-clamp-2 text-sm">{q.enunciado}</p>
            </button>
            {aberta === q.id && (
              <div className="border-t border-slate-200 p-3 dark:border-slate-800">
                <CabecalhoQuestao q={q} />
                <p className="texto-pre">{q.enunciado}</p>
                <Explicacao q={q} marcada={ultima.marcada} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Anotacoes() {
  const notasTopico = useStore((s) => s.notasTopico);
  const plano = useStore((s) => s.plano);
  const comNota = Object.entries(notasTopico).filter(([, t]) => t.trim());
  const dias = plano.filter((d) => d.anotacoes.trim());
  if (!comNota.length && !dias.length) return <Vazio>Sem anotações. Escreva nos tópicos da Lei seca ou nos dias do cronograma.</Vazio>;
  return (
    <div className="space-y-4">
      {comNota.length > 0 && (
        <Cartao titulo="Por tópico">
          <ul className="space-y-3">
            {comNota.map(([id, txt]) => {
              const t = topicoPorId[id];
              return (
                <li key={id}>
                  <Link to={t?.lei ? `/lei-seca/${t.lei}?topico=${id}` : '/lei-seca'} className="text-sm font-semibold text-blue-800 dark:text-blue-300">{t?.nome ?? id}</Link>
                  <p className="texto-pre text-sm">{txt}</p>
                </li>
              );
            })}
          </ul>
        </Cartao>
      )}
      {dias.length > 0 && (
        <Cartao titulo="Por dia">
          <ul className="space-y-3">
            {dias.map((d) => (
              <li key={d.data}>
                <Link to={`/cronograma/${d.data}`} className="text-sm font-semibold text-blue-800 dark:text-blue-300">{formatarData(d.data)} – {d.titulo}</Link>
                <p className="texto-pre text-sm">{d.anotacoes}</p>
              </li>
            ))}
          </ul>
        </Cartao>
      )}
    </div>
  );
}
