// Conteúdo obrigatório: artigos do Bloco II por chance de cair na prova, com o texto da lei embutido.
import { useMemo, useState } from 'react';
import { ChipFaixa, SeloCaiu } from '../components/Incidencia';
import { rotuloDispositivo } from '../components/QuestaoCard';
import { TextoLei } from '../components/TextoLei';
import { Barra, Cartao, Titulo, cx, pct } from '../components/ui';
import { MATERIAS_RAIOX, nomeCurto } from '../lib/incidencia';
import { CONTEUDO, NIVEIS, type ConteudoPrioritario, type Nivel } from '../lib/prioridade';
import { STATUS } from '../lib/statusArtigo';
import { useTextosLei } from '../lib/textosLei';
import type { EstadoArtigo } from '../lib/types';
import { useStore } from '../store/store';

const estudado = (e?: EstadoArtigo) => !!e && e.status !== 'nao_lido';

export default function Obrigatorio() {
  const artigos = useStore((s) => s.artigos);
  const [nivel, setNivel] = useState<Nivel>(3);
  const [materia, setMateria] = useState<string>('todas');
  const [ocultarDominados, setOcultarDominados] = useState(false);
  const [comoCalcula, setComoCalcula] = useState(false);

  const resumo = NIVEIS.map((n) => {
    const itens = CONTEUDO.filter((c) => c.nivel === n.id);
    return { ...n, total: itens.length, lidos: itens.filter((c) => estudado(artigos[c.d.id])).length,
      dominados: itens.filter((c) => artigos[c.d.id]?.status === 'dominado').length };
  });

  const grupos = useMemo(() => {
    const lista = CONTEUDO.filter((c) => c.nivel === nivel && (materia === 'todas' || c.faixa.materia === materia)
      && !(ocultarDominados && artigos[c.d.id]?.status === 'dominado'));
    const m = new Map<string, ConteudoPrioritario[]>();
    for (const c of lista) m.set(c.faixa.id, [...(m.get(c.faixa.id) ?? []), c]);
    return [...m.values()];
  }, [nivel, materia, ocultarDominados, artigos]);

  const atual = resumo.find((r) => r.id === nivel)!;

  return (
    <div className="space-y-4">
      <Titulo voltar="/mais" sub="Artigos do Bloco II (Conhecimentos Específicos) organizados pela chance de cair em 2026, com o texto da lei aqui mesmo.">
        Conteúdo obrigatório
      </Titulo>

      <div className="grid grid-cols-2 gap-2">
        {resumo.map((r) => (
          <button key={r.id} onClick={() => setNivel(r.id)} aria-pressed={nivel === r.id}
            className={cx('rounded-2xl border p-3 text-left', nivel === r.id ? 'border-blue-600 ring-2 ring-blue-600/30' : 'border-slate-200 dark:border-slate-800', 'bg-white dark:bg-slate-900')}>
            <span className={cx('inline-block rounded-full px-2 py-0.5 text-xs font-semibold', r.cls)}>{r.rotulo}</span>
            <p className="mt-1 text-lg font-bold">{r.lidos}/{r.total}</p>
            <p className="text-xs text-slate-500">estudados · {r.dominados} dominados</p>
            <Barra valor={pct(r.lidos, r.total)} className="mt-1.5" />
          </button>
        ))}
      </div>

      <Cartao>
        <p className="text-sm"><b>{atual.rotulo}:</b> {atual.desc}.</p>
        <button className="mt-1 text-sm font-medium text-blue-800 dark:text-blue-300" onClick={() => setComoCalcula(!comoCalcula)}>
          {comoCalcula ? 'Esconder' : 'Como a chance é calculada'}
        </button>
        {comoCalcula && (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
            <li>Cada matéria tem a projeção de questões para 2026 do Raio-X do Edital (ex.: Penal 6, Constitucional 5).</li>
            <li>A chance de uma faixa cair é calculada pela fatia dela nas questões de 2023 e 2024 da matéria: 1 − (1 − fatia)<sup>questões</sup>.</li>
            <li>Faixas com 70% ou mais são <b>obrigatórias</b>, de 55% a 69% de <b>alta</b> chance, de 35% a 54% de <b>média</b> e abaixo disso de <b>baixa</b>.</li>
            <li>Artigo que caiu nas duas provas é sempre obrigatório. Se caiu em uma, sobe um nível. Se está no checklist VUNESP, fica no nível da faixa. Se nunca caiu, desce um nível.</li>
            <li>É uma estimativa estatística, não uma garantia: a banca pode cobrar qualquer artigo do edital.</li>
          </ul>
        )}
      </Cartao>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {[{ id: 'todas', nome: 'Todas' }, ...MATERIAS_RAIOX].map((m) => (
          <button key={m.id} onClick={() => setMateria(m.id)}
            className={cx('shrink-0 rounded-full px-3 py-1.5 text-sm', materia === m.id ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-800')}>
            {m.nome.replace('Direito ', '').replace('Legislação Especial + NSCGJ', 'Leg. Especial')}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5" checked={ocultarDominados} onChange={(e) => setOcultarDominados(e.target.checked)} />
        Ocultar artigos já dominados
      </label>

      {grupos.length === 0 && <Cartao><p className="text-sm text-slate-500">Nada aqui com esse filtro.</p></Cartao>}
      {grupos.map((itens) => {
        const f = itens[0].faixa;
        return (
          <Cartao key={f.id}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold leading-snug">{nomeCurto(f)}</span>
              <span className="flex shrink-0 items-center gap-1.5">
                <ChipFaixa f={f} />
                <span className="whitespace-nowrap text-xs font-semibold text-slate-600 dark:text-slate-300">{Math.round(itens[0].chance * 100)}% de chance</span>
              </span>
            </div>
            <ul className="space-y-1.5">
              {itens.map((c) => <ItemConteudo key={c.d.id} c={c} />)}
            </ul>
          </Cartao>
        );
      })}
    </div>
  );
}

function ItemConteudo({ c }: { c: ConteudoPrioritario }) {
  const estado = useStore((s) => s.artigos[c.d.id]);
  const definirStatus = useStore((s) => s.definirStatusArtigo);
  const [aberto, setAberto] = useState(false);
  const textos = useTextosLei();
  const status = STATUS.find((s) => s.id === (estado?.status ?? 'nao_lido'))!;
  const texto = textos?.[c.d.id];

  return (
    <li className="rounded-xl border border-slate-200 dark:border-slate-800">
      <button className="flex min-h-[48px] w-full items-start justify-between gap-2 px-3 py-2.5 text-left" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{rotuloDispositivo(c.d.id)}</span>
          {texto?.rub && <span className="block truncate text-xs text-slate-500">{texto.rub}</span>}
          {(c.anos || c.checklist) && (
            <span className="mt-1 flex flex-wrap gap-1">
              <SeloCaiu id={c.d.id} />
              {c.checklist && <span className="inline-flex whitespace-nowrap rounded-md bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">✓ checklist</span>}
            </span>
          )}
        </span>
        <span className={cx('mt-0.5 shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold leading-none', status.cls)}>{status.rotulo}</span>
      </button>
      {aberto && (
        <div className="space-y-3 border-t border-slate-200 p-3 dark:border-slate-800">
          <p className="text-xs text-slate-500">Por que está aqui: {c.motivo}.</p>
          {!textos ? <p className="text-sm text-slate-500">Carregando o texto da lei…</p>
            : texto ? <TextoLei a={texto} /> : <p className="text-sm text-slate-500">Texto indisponível – abra pela aba Lei seca.</p>}
          <div className="grid grid-cols-4 gap-1">
            {STATUS.map((s) => (
              <button key={s.id} onClick={() => definirStatus(c.d.id, s.id)}
                className={cx('min-h-[40px] rounded-lg text-xs font-medium', status.id === s.id ? s.cls : 'bg-slate-100 dark:bg-slate-800')}>
                {s.rotulo}
              </button>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}
