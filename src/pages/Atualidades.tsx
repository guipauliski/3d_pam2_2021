import { useState } from 'react';
import { confirmar } from '../components/Dialogo';
import { Botao, Cartao, Rotulo, Selo, Titulo, Vazio, campo } from '../components/ui';
import { formatarData, hoje } from '../lib/datas';
import type { Noticia } from '../lib/types';
import { useStore } from '../store/store';

const SUGESTOES = ['política', 'economia', 'sociedade', 'cultura', 'internacional', 'meio ambiente', 'tecnologia', 'São Paulo', 'Judiciário'];

export default function Atualidades() {
  const noticias = useStore((s) => s.noticias);
  const salvar = useStore((s) => s.salvarNoticia);
  const remover = useStore((s) => s.removerNoticia);
  const adicionarFlashcard = useStore((s) => s.adicionarFlashcard);
  const [form, setForm] = useState({ data: hoje(), tema: '', resumo: '', fonte: '', tags: '' });
  const [criarCartao, setCriarCartao] = useState(true);
  const [filtro, setFiltro] = useState('');
  const [busca, setBusca] = useState('');

  const tags = [...new Set(noticias.flatMap((n) => n.tags))].sort();
  const lista = noticias
    .filter((n) => !filtro || n.tags.includes(filtro))
    .filter((n) => !busca || `${n.tema} ${n.resumo}`.toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => b.data.localeCompare(a.data));

  const onSalvar = () => {
    const n: Noticia = {
      id: `not-${Date.now().toString(36)}`, data: form.data, tema: form.tema.trim(), resumo: form.resumo.trim(), fonte: form.fonte.trim(),
      tags: form.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
    };
    salvar(n);
    if (criarCartao) {
      adicionarFlashcard({ frente: `Atualidades (${formatarData(n.data, false)}): ${n.tema}`, verso: `${n.resumo}${n.fonte ? `\n\nFonte: ${n.fonte}` : ''}`, origem: 'noticia', ref: n.id, materia: 'atualidades' });
    }
    setForm({ data: hoje(), tema: '', resumo: '', fonte: '', tags: '' });
  };

  return (
    <div className="space-y-4">
      <Titulo sub="Fatos políticos, econômicos, sociais e culturais, nacionais e internacionais, a partir do 1º semestre de 2026 (3 questões junto com o EPD).">Atualidades</Titulo>

      <Cartao titulo="Registrar notícia">
        <div className="space-y-2">
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <Rotulo texto="Data"><input type="date" className={campo} value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} /></Rotulo>
            <Rotulo texto="Tema"><input className={campo} value={form.tema} onChange={(e) => setForm({ ...form, tema: e.target.value })} placeholder="Ex.: reforma tributária" /></Rotulo>
          </div>
          <Rotulo texto="Resumo"><textarea className={campo} rows={3} value={form.resumo} onChange={(e) => setForm({ ...form, resumo: e.target.value })} placeholder="O que aconteceu, quem, quando, por que importa" /></Rotulo>
          <Rotulo texto="Fonte"><input className={campo} value={form.fonte} onChange={(e) => setForm({ ...form, fonte: e.target.value })} placeholder="Veículo ou link" /></Rotulo>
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

      <input className={campo} placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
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
                  <p className="text-xs text-slate-500">{formatarData(n.data, false)}</p>
                  <p className="font-semibold">{n.tema}</p>
                </div>
                <button className="text-sm text-slate-400" aria-label="Excluir" onClick={async () => { if (await confirmar('Excluir esta notícia?', true)) remover(n.id); }}>✕</button>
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
