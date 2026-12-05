import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Botao, Cartao, Rotulo, Selo, Titulo, Vazio, campo } from '../components/ui';
import { formatarData, hoje } from '../lib/datas';
import { leiPorId } from '../lib/edital';
import type { Noticia } from '../lib/types';
import { useStore } from '../store/store';

const SUGESTOES = ['política', 'economia', 'sociedade', 'cultura', 'internacional', 'meio ambiente', 'tecnologia', 'São Paulo', 'Judiciário', 'pessoa com deficiência'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeMes = (am: string) => `${MESES[Number(am.slice(5, 7)) - 1]}/${am.slice(0, 4)}`;

export default function Atualidades() {
  const noticias = useStore((s) => s.noticias);
  const salvar = useStore((s) => s.salvarNoticia);
  const remover = useStore((s) => s.removerNoticia);
  const adicionarFlashcard = useStore((s) => s.adicionarFlashcard);
  const [form, setForm] = useState({ data: hoje(), tema: '', resumo: '', veiculo: '', fonte: '', tags: '' });
  const [mes, setMes] = useState('');
  const [criarCartao, setCriarCartao] = useState(true);
  const [filtro, setFiltro] = useState('');
  const [busca, setBusca] = useState('');

  const tags = [...new Set(noticias.flatMap((n) => n.tags))].sort();
  const meses = [...new Set(noticias.map((n) => n.data.slice(0, 7)))].sort().reverse();
  const veiculos = [...new Set(noticias.map((n) => n.veiculo).filter(Boolean))] as string[];
  const lista = noticias
    .filter((n) => !mes || n.data.startsWith(mes))
    .filter((n) => !filtro || n.tags.includes(filtro))
    .filter((n) => !busca || `${n.tema} ${n.resumo} ${n.veiculo ?? ''}`.toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => b.data.localeCompare(a.data));

  const onSalvar = () => {
    const n: Noticia = {
      id: `not-${Date.now().toString(36)}`, data: form.data, tema: form.tema.trim(), resumo: form.resumo.trim(), fonte: form.fonte.trim(),
      veiculo: form.veiculo.trim() || undefined,
      tags: form.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
    };
    salvar(n);
    if (criarCartao) {
      adicionarFlashcard({ frente: `Atualidades (${formatarData(n.data, false)}): ${n.tema}`, verso: `${n.resumo}${n.veiculo || n.fonte ? `\n\nFonte: ${[n.veiculo, n.fonte].filter(Boolean).join(' – ')}` : ''}`, origem: 'noticia', ref: n.id, materia: 'atualidades' });
    }
    setForm({ data: hoje(), tema: '', resumo: '', veiculo: form.veiculo, fonte: '', tags: '' });
  };

  return (
    <div className="space-y-4">
      <Titulo sub="Fatos políticos, econômicos, sociais e culturais, nacionais e internacionais, a partir do 1º semestre de 2026 (3 questões junto com o EPD).">Atualidades</Titulo>

      <Cartao className="border-red-300 dark:border-red-900">
        <p className="font-semibold">Prioridade alta: Estatuto da Pessoa com Deficiência</p>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">Caiu 2 vezes por ano. São 27 artigos no edital: arts. 1º a 13, 34 a 38 e 79 a 87 da {leiPorId.epd?.nome ?? 'Lei 13.146/2015'}.</p>
        <Link to="/lei-seca/epd" className="mt-2 inline-block text-sm font-medium text-blue-800 dark:text-blue-300">Abrir os artigos na lei seca →</Link>
      </Cartao>

      <Cartao titulo="Registrar notícia">
        <div className="space-y-2">
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <Rotulo texto="Data"><input type="date" className={campo} value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} /></Rotulo>
            <Rotulo texto="Tema"><input className={campo} value={form.tema} onChange={(e) => setForm({ ...form, tema: e.target.value })} placeholder="Ex.: reforma tributária" /></Rotulo>
          </div>
          <Rotulo texto="Resumo"><textarea className={campo} rows={3} value={form.resumo} onChange={(e) => setForm({ ...form, resumo: e.target.value })} placeholder="O que aconteceu, quem, quando, por que importa" /></Rotulo>
          <div className="grid grid-cols-2 gap-2">
            <Rotulo texto="Veículo">
              <input className={campo} list="veiculos" value={form.veiculo} onChange={(e) => setForm({ ...form, veiculo: e.target.value })} placeholder="Ex.: Agência Brasil" />
              <datalist id="veiculos">{veiculos.map((v) => <option key={v} value={v} />)}</datalist>
            </Rotulo>
            <Rotulo texto="Link (opcional)"><input className={campo} value={form.fonte} onChange={(e) => setForm({ ...form, fonte: e.target.value })} placeholder="https://…" /></Rotulo>
          </div>
          <Rotulo texto="Tags (separadas por vírgula)"><input className={campo} value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></Rotulo>
          <div className="flex flex-wrap gap-1">
            {SUGESTOES.map((s) => (
              <button key={s} className="rounded-full bg-slate-100 px-2 py-1 text-xs dark:bg-slate-800"
                onClick={() => setForm({ ...form, tags: form.tags ? `${form.tags}, ${s}` : s })}>+ {s}</button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={criarCartao} onChange={(e) => setCriarCartao(e.target.checked)} />Criar flashcard para revisar</label>
          <Botao className="w-full" disabled={!form.tema.trim() || !form.resumo.trim()} onClick={onSalvar}>Salvar notícia</Botao>
        </div>
      </Cartao>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <input className={campo} placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select className={campo} aria-label="Filtrar por mês" value={mes} onChange={(e) => setMes(e.target.value)}>
          <option value="">Todos os meses</option>
          {meses.map((m) => <option key={m} value={m}>{nomeMes(m)}</option>)}
        </select>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          <button onClick={() => setFiltro('')} className={`rounded-full px-3 py-1 text-sm ${!filtro ? 'bg-blue-800 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}>todas</button>
          {tags.map((t) => (
            <button key={t} onClick={() => setFiltro(t)} className={`rounded-full px-3 py-1 text-sm ${filtro === t ? 'bg-blue-800 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}>{t}</button>
          ))}
        </div>
      )}
      {lista.length ? (
        <ul className="space-y-2">
          {lista.map((n) => (
            <li key={n.id} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500">{formatarData(n.data, false)}{n.veiculo && <> · <b>{n.veiculo}</b></>}</p>
                  <p className="font-semibold">{n.tema}</p>
                </div>
                <button className="text-sm text-slate-400" aria-label="Excluir" onClick={() => confirm('Excluir esta notícia?') && remover(n.id)}>✕</button>
              </div>
              <p className="texto-pre mt-1 text-sm">{n.resumo}</p>
              {n.fonte && <p className="mt-1 break-all text-xs text-slate-500">Fonte: {/^https?:/.test(n.fonte) ? <a className="underline" href={n.fonte} target="_blank" rel="noreferrer">{n.fonte}</a> : n.fonte}</p>}
              {n.tags.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{n.tags.map((t) => <Selo key={t}>{t}</Selo>)}</div>}
            </li>
          ))}
        </ul>
      ) : <Vazio>Nenhuma notícia registrada.</Vazio>}
    </div>
  );
}
