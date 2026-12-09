// Caixa de conversa com o tutor IA. Reaproveitada na questão, no tópico de lei seca e na tela Tutor.
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { iaConfigurada, mensagemDeErro, perguntarTutor, type MensagemTutor } from '../lib/ia';
import { Botao, campo, cx } from './ui';

export function TutorIA({ contexto, sugestoes = [], placeholder = 'Pergunte ao tutor…' }: { contexto: string; sugestoes?: string[]; placeholder?: string }) {
  const [historico, setHistorico] = useState<MensagemTutor[]>([]);
  const [parcial, setParcial] = useState('');
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const abortar = useRef<AbortController>();

  if (!iaConfigurada()) {
    return (
      <p className="rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
        O tutor IA é opcional e usa sua chave da API Claude. <Link to="/config" className="font-medium text-blue-800 underline dark:text-blue-300">Configurar</Link>
      </p>
    );
  }

  const enviar = async (pergunta: string) => {
    if (!pergunta.trim() || carregando) return;
    const novo: MensagemTutor[] = [...historico, { papel: 'user', texto: pergunta.trim() }];
    setHistorico(novo);
    setTexto('');
    setErro('');
    setParcial('');
    setCarregando(true);
    abortar.current = new AbortController();
    try {
      const resposta = await perguntarTutor(novo, contexto, setParcial, abortar.current.signal);
      setHistorico([...novo, { papel: 'assistant', texto: resposta }]);
    } catch (e) {
      if (!abortar.current.signal.aborted) setErro(mensagemDeErro(e));
      setHistorico(historico); // devolve a pergunta para tentar de novo
      setTexto(pergunta);
    } finally {
      setParcial('');
      setCarregando(false);
    }
  };

  return (
    <div className="space-y-3">
      {historico.length === 0 && sugestoes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {sugestoes.map((s) => (
            <button key={s} onClick={() => enviar(s)} className="min-h-[36px] rounded-full bg-blue-50 px-3 text-left text-sm text-blue-900 dark:bg-blue-950/50 dark:text-blue-200">{s}</button>
          ))}
        </div>
      )}
      {historico.map((m, i) => <Bolha key={i} papel={m.papel} texto={m.texto} />)}
      {carregando && <Bolha papel="assistant" texto={parcial || 'Pensando…'} />}
      {erro && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-900 dark:bg-red-950/40 dark:text-red-200">{erro}</p>}
      <div className="flex gap-2">
        <textarea className={cx(campo, 'text-sm')} rows={2} placeholder={placeholder} value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(texto); } }} />
        {carregando
          ? <Botao variante="secundario" onClick={() => abortar.current?.abort()}>Parar</Botao>
          : <Botao disabled={!texto.trim()} onClick={() => enviar(texto)}>Enviar</Botao>}
      </div>
      {historico.length > 0 && !carregando && (
        <button className="text-xs text-slate-500" onClick={() => setHistorico([])}>Limpar conversa</button>
      )}
      <p className="text-xs text-slate-500">Respostas geradas por IA podem errar. Confira sempre no texto oficial da lei.</p>
    </div>
  );
}

function Bolha({ papel, texto }: { papel: MensagemTutor['papel']; texto: string }) {
  return (
    <div className={cx('texto-pre rounded-xl p-3 text-sm', papel === 'user'
      ? 'ml-8 bg-blue-800 text-white dark:bg-blue-700'
      : 'mr-4 border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900')}>
      {texto}
    </div>
  );
}

/** Botão que abre o tutor sob demanda (não ocupa espaço até o aluno pedir). */
export function TutorExpansivel({ rotulo = '💬 Perguntar ao tutor IA', ...p }: Parameters<typeof TutorIA>[0] & { rotulo?: string }) {
  const [aberto, setAberto] = useState(false);
  return aberto ? (
    <div className="rounded-xl border border-blue-200 p-3 dark:border-blue-900">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold">Tutor IA</span>
        <button className="text-sm text-slate-500" onClick={() => setAberto(false)}>Fechar</button>
      </div>
      <TutorIA {...p} />
    </div>
  ) : (
    <Botao variante="secundario" className="w-full" onClick={() => setAberto(true)}>{rotulo}</Botao>
  );
}
