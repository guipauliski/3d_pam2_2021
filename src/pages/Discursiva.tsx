import { useEffect, useState } from 'react';
import { Barra, Botao, Cartao, Rotulo, Selo, Titulo, Vazio, campo, cx, pct } from '../components/ui';
import dados from '../data/discursiva.json';
import { formatarData, formatarDuracao, hoje, inicioSemana, somarDias } from '../lib/datas';
import { notaDiscursiva } from '../lib/simulado';
import type { RedacaoDiscursiva, TemaDiscursiva } from '../lib/types';
import { useStore } from '../store/store';

const TEMAS = dados.temas as TemaDiscursiva[];
const CRITERIOS = dados.criterios;
/** A nota do checklist é calculada de 0 a 40 e convertida para o valor de cada questão. Meta = 60% (24/40). */
const META_FRACAO = 0.6;
const CARACTERES_POR_LINHA = 70; // estimativa de uma linha manuscrita

function contarLinhas(texto: string) {
  return texto.split('\n').reduce((s, p) => s + Math.max(1, Math.ceil(p.length / CARACTERES_POR_LINHA)), 0) - (texto ? 0 : 1);
}

export default function Discursiva() {
  const redacoes = useStore((s) => s.redacoes);
  const salvar = useStore((s) => s.salvarRedacao);
  const remover = useStore((s) => s.removerRedacao);
  const cfg = useStore((s) => s.configDiscursiva);
  const definirCfg = useStore((s) => s.definirConfigDiscursiva);
  const [verCfg, setVerCfg] = useState(false);
  const escala = (n40: number) => Math.round((n40 / 40) * cfg.valorPorQuestao * 10) / 10;
  const META = Math.round(cfg.valorPorQuestao * META_FRACAO * 10) / 10;
  const seg = inicioSemana(hoje());
  const daSemana = redacoes.filter((r) => r.data >= seg && r.data <= somarDias(seg, 6)).length;
  const [temaId, setTemaId] = useState(TEMAS[0].id);
  const [texto, setTexto] = useState('');
  const limiteLinhas = cfg.linhas;
  const [verRoteiro, setVerRoteiro] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [rodando, setRodando] = useState(false);
  const [notas, setNotas] = useState<Record<string, number>>({});
  const [zeros, setZeros] = useState<Record<number, boolean>>({});
  const [salvo, setSalvo] = useState('');
  const [editId, setEditId] = useState<string>();

  const tema = TEMAS.find((t) => t.id === temaId)!;
  const linhas = contarLinhas(texto);
  const palavras = texto.trim() ? texto.trim().split(/\s+/).length : 0;
  const nota40 = notaDiscursiva(notas, CRITERIOS.map((c) => c.id));
  const nota = escala(nota40);
  const riscoZero = dados.causasNotaZero.some((_, i) => !zeros[i]);

  useEffect(() => {
    if (!rodando) return;
    const t = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [rodando]);

  const novo = (id = temaId) => {
    setTemaId(id); setTexto(''); setNotas({}); setZeros({}); setSegundos(0); setRodando(false); setVerRoteiro(false); setSalvo(''); setEditId(undefined);
  };

  const onSalvar = () => {
    const r: RedacaoDiscursiva = {
      id: editId ?? `red-${Date.now().toString(36)}`, tema: temaId, data: hoje(), texto,
      checklist: notas, nota: nota40, duracaoSeg: segundos
    };
    salvar(r);
    setEditId(r.id);
    setRodando(false);
    setSalvo(`Salvo! Nota estimada ${nota.toFixed(1)}/${cfg.valorPorQuestao} ${nota >= META ? '– acima da meta ✓' : `– faltam ${(META - nota).toFixed(1)} para a meta`}.`);
  };

  const abrir = (r: RedacaoDiscursiva) => {
    setTemaId(r.tema); setTexto(r.texto); setNotas(r.checklist); setSegundos(r.duracaoSeg); setEditId(r.id); setZeros({}); setSalvo('');
    window.scrollTo(0, 0);
  };

  return (
    <div className="space-y-4">
      <Titulo sub={`2 questões sobre Conhecimentos Específicos · ${cfg.valorPorQuestao} pontos cada · ${cfg.linhas} linhas · meta ≥ ${META} por questão.`}>Treino de discursiva</Titulo>

      <Cartao titulo="Meta da semana" acao={
        <button className="text-sm font-medium text-blue-800 dark:text-blue-300" onClick={() => setVerCfg(!verCfg)}>{verCfg ? 'Fechar' : 'Configurar'}</button>
      }>
        <div className="flex items-center gap-3">
          <p className="text-2xl font-bold">{daSemana}/{cfg.metaSemanal}</p>
          <div className="flex-1"><Barra valor={pct(Math.min(daSemana, cfg.metaSemanal), cfg.metaSemanal)} cor={daSemana >= cfg.metaSemanal ? 'bg-emerald-600' : undefined} /></div>
        </div>
        <p className="mt-1 text-xs text-slate-500">Respostas cronometradas salvas nesta semana (segunda a domingo). O cronograma já reserva quarta e domingo.</p>
        {verCfg && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Rotulo texto="Linhas por questão">
              <input type="number" min={5} max={90} className={campo} value={cfg.linhas} onChange={(e) => definirCfg({ linhas: Number(e.target.value) || 30 })} />
            </Rotulo>
            <Rotulo texto="Valor por questão">
              <input type="number" min={1} max={100} className={campo} value={cfg.valorPorQuestao} onChange={(e) => definirCfg({ valorPorQuestao: Number(e.target.value) || 20 })} />
            </Rotulo>
            <Rotulo texto="Meta semanal">
              <input type="number" min={1} max={14} className={campo} value={cfg.metaSemanal} onChange={(e) => definirCfg({ metaSemanal: Number(e.target.value) || 2 })} />
            </Rotulo>
          </div>
        )}
      </Cartao>

      <Cartao titulo="Tema">
        <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">Tema mais provável: <b>procedimento para cumprir um mandado</b>. Os temas marcados com ★ vêm primeiro.</p>
        <select className={campo} value={temaId} onChange={(e) => novo(e.target.value)}>
          <optgroup label="★ Cumprimento de mandado (prioridade)">
            {TEMAS.filter((t) => t.prioritario).map((t) => <option key={t.id} value={t.id}>★ {t.titulo}</option>)}
          </optgroup>
          <optgroup label="Outros temas">
            {TEMAS.filter((t) => !t.prioritario).map((t) => <option key={t.id} value={t.id}>{t.titulo}</option>)}
          </optgroup>
        </select>
        <p className="mt-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800">{tema.enunciado}</p>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Base legal sugerida: {tema.dispositivos.join(' · ')}</p>
        <button className="mt-2 text-sm font-medium text-blue-800 dark:text-blue-300" onClick={() => setVerRoteiro(!verRoteiro)}>
          {verRoteiro ? 'Esconder roteiro' : 'Mostrar roteiro de resposta (tente sem antes!)'}
        </button>
        {verRoteiro && (
          <>
            <ul className="mt-2 list-disc pl-5 text-sm">{tema.dicas.map((d) => <li key={d}>{d}</li>)}</ul>
            <p className="mt-1 text-xs text-slate-500">Roteiro autoral: confira cada ponto no texto oficial (aba Lei seca).</p>
          </>
        )}
      </Cartao>

      <Cartao titulo="Sua resposta" acao={
        <div className="flex items-center gap-2">
          <span className="font-mono text-lg tabular-nums">{formatarDuracao(segundos)}</span>
          <Botao variante={rodando ? 'secundario' : 'primario'} className="min-h-[36px] px-3" onClick={() => setRodando(!rodando)}>{rodando ? 'Pausar' : 'Iniciar'}</Botao>
        </div>
      }>
        <textarea
          className={cx(campo, 'min-h-[320px] font-serif text-[17px] leading-7')}
          placeholder="Escreva como se fosse na folha de resposta: introdução curta, desenvolvimento com os dispositivos legais e conclusão."
          value={texto}
          onChange={(e) => { setTexto(e.target.value); if (!rodando && !segundos) setRodando(true); }}
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className={cx(linhas > limiteLinhas && 'font-semibold text-red-600')}>~{Math.max(0, linhas)} de {limiteLinhas} linhas · {palavras} palavras</span>
          <label className="flex items-center gap-1 text-slate-500">
            limite
            <input type="number" min={5} max={90} className="w-16 rounded-lg border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-700" value={limiteLinhas} onChange={(e) => definirCfg({ linhas: Number(e.target.value) || 30 })} />
          </label>
        </div>
        <p className="mt-1 text-xs text-slate-500">Linhas estimadas a ~{CARACTERES_POR_LINHA} caracteres por linha manuscrita. Ajuste o limite conforme a folha de resposta da prova. Ritmo sugerido: 1h20 para as duas questões (~40 min cada).</p>
      </Cartao>

      <Cartao titulo="Autoavaliação (critérios do edital)">
        <ul className="space-y-3">
          {CRITERIOS.map((c) => (
            <li key={c.id}>
              <div className="flex justify-between text-sm"><span className="font-medium">{c.nome}</span><span>{notas[c.id] ?? 0}/5</span></div>
              <p className="text-xs text-slate-500">{c.dica}</p>
              <input type="range" min={0} max={5} step={1} className="mt-1 w-full accent-blue-700" value={notas[c.id] ?? 0}
                onChange={(e) => setNotas({ ...notas, [c.id]: Number(e.target.value) })} />
            </li>
          ))}
        </ul>
        <div className={cx('mt-4 rounded-xl p-3 text-center', nota >= META ? 'bg-emerald-100 dark:bg-emerald-950' : 'bg-amber-100 dark:bg-amber-950')}>
          <p className="text-3xl font-bold">{nota.toFixed(1)} <span className="text-base font-normal">/ {cfg.valorPorQuestao}</span></p>
          <p className="text-sm">Meta: ≥ {META} pontos {nota >= META ? '✓' : ''}</p>
        </div>

        <h3 className="mt-4 text-sm font-semibold">Confira as causas de nota ZERO:</h3>
        <ul className="mt-2 space-y-1">
          {dados.causasNotaZero.map((c, i) => (
            <li key={c}>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-0.5 h-5 w-5" checked={!!zeros[i]} onChange={(e) => setZeros({ ...zeros, [i]: e.target.checked })} />
                <span>Não cometi: {c}</span>
              </label>
            </li>
          ))}
        </ul>
        {riscoZero && <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">Marque todos os itens acima para ter certeza de que a resposta não zeraria.</p>}
        <div className="mt-4 flex gap-2">
          <Botao className="flex-1" disabled={!texto.trim()} onClick={onSalvar}>{editId ? 'Salvar alterações' : 'Salvar resposta'}</Botao>
          <Botao variante="secundario" onClick={() => novo()}>Nova</Botao>
        </div>
        {salvo && <p className="mt-2 text-sm">{salvo}</p>}
      </Cartao>

      <Cartao titulo="Histórico">
        {redacoes.length ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...redacoes].reverse().map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <button className="min-w-0 text-left" onClick={() => abrir(r)}>
                  <p className="truncate font-medium">{TEMAS.find((t) => t.id === r.tema)?.titulo ?? r.tema}</p>
                  <p className="text-xs text-slate-500">{formatarData(r.data, false)} · {formatarDuracao(r.duracaoSeg)}</p>
                </button>
                <span className="flex shrink-0 items-center gap-2">
                  <Selo tom={escala(r.nota) >= META ? 'verde' : 'amarelo'}>{escala(r.nota).toFixed(1)}</Selo>
                  <button className="text-slate-400" aria-label="Excluir" onClick={() => confirm('Excluir esta resposta?') && remover(r.id)}>✕</button>
                </span>
              </li>
            ))}
          </ul>
        ) : <Vazio>Nenhuma resposta salva ainda.</Vazio>}
      </Cartao>
    </div>
  );
}
