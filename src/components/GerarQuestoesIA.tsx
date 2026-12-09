// Gera questões estilo VUNESP com IA a partir do texto oficial colado na lei seca e as salva no banco.
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { dispositivosDoTopico, leiPorId, topicoPorId } from '../lib/edital';
import { gerarQuestoes, iaConfigurada, mensagemDeErro } from '../lib/ia';
import { useStore } from '../store/store';
import { Botao, campo } from './ui';

export function GerarQuestoesIA({ topico }: { topico: string }) {
  const artigos = useStore((s) => s.artigos);
  const extras = useStore((s) => s.extras);
  const importar = useStore((s) => s.importarQuestoes);
  const [qtd, setQtd] = useState(3);
  const [carregando, setCarregando] = useState(false);
  const [msg, setMsg] = useState<{ txt: string; erro?: boolean }>();
  const abortar = useRef<AbortController>();

  if (!iaConfigurada()) return null;
  const t = topicoPorId[topico];
  if (!t) return null;

  const sigla = t.lei ? leiPorId[t.lei]?.sigla ?? t.lei : '';
  const textos = [...dispositivosDoTopico(t), ...extras.filter((e) => e.topico === topico)]
    .filter((d) => artigos[d.id]?.texto?.trim())
    .map((d) => ({ rotulo: `${sigla}, ${d.rotulo}`, texto: artigos[d.id]!.texto! }));

  const gerar = async () => {
    setCarregando(true);
    setMsg(undefined);
    abortar.current = new AbortController();
    try {
      const r = await gerarQuestoes(topico, textos, qtd, abortar.current.signal);
      if (r.itens.length) importar(r.itens);
      setMsg({ txt: `${r.itens.length} questão(ões) criada(s) e salva(s) no banco.${r.erros.length ? ` ${r.erros.length} descartada(s) por formato inválido.` : ''}`, erro: !r.itens.length });
    } catch (e) {
      if (!abortar.current.signal.aborted) setMsg({ txt: mensagemDeErro(e), erro: true });
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="space-y-2 rounded-xl border border-violet-200 p-3 text-sm dark:border-violet-900">
      <p className="font-semibold">✨ Gerar questões com IA</p>
      <p className="text-xs text-slate-600 dark:text-slate-400">
        {textos.length
          ? `Usa o texto oficial que você colou (${textos.length} artigo(s)).`
          : 'Você ainda não colou o texto oficial deste tópico; a IA usará o que sabe da lei (menos confiável). Cole os artigos para melhores questões.'}
      </p>
      <div className="flex gap-2">
        <select className={campo} value={qtd} onChange={(e) => setQtd(Number(e.target.value))} disabled={carregando}>
          {[1, 3, 5].map((n) => <option key={n} value={n}>{n} questão(ões)</option>)}
        </select>
        {carregando
          ? <Botao variante="secundario" onClick={() => abortar.current?.abort()}>Cancelar</Botao>
          : <Botao onClick={gerar}>Gerar</Botao>}
      </div>
      {carregando && <p className="text-xs text-slate-500">Gerando… pode levar cerca de um minuto.</p>}
      {msg && (
        <p className={msg.erro ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}>
          {msg.txt} {!msg.erro && <Link className="font-medium underline" to={`/questoes?topico=${topico}`}>Resolver agora</Link>}
        </p>
      )}
    </div>
  );
}
