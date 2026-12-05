import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Botao, Cartao, Rotulo, Selo, Titulo, Vazio, campo } from '../components/ui';
import { formatarCurta, hoje } from '../lib/datas';
import { edital } from '../lib/edital';
import { MATERIAS_RAIOX } from '../lib/incidencia';
import { COMPOSICAO_OFICIAL, DISTRIBUICAO_PADRAO, ORDEM_BLOCO_II, embaralhar, grupoDaQuestao, montarSimulado } from '../lib/simulado';
import type { GrupoSimuladoId, ResultadoSimulado } from '../lib/types';
import { useBanco, useStore, type SimuladoEmAndamento } from '../store/store';

const MINIS: { id: string; nome: string; comp: Partial<Record<GrupoSimuladoId, number>> }[] = [
  { id: 'pt', nome: 'Bloco I – Português (15)', comp: { PT: 15 } },
  { id: 'esp', nome: 'Bloco II – Específicos (40)', comp: { ESP: 40 } },
  { id: 'esp20', nome: 'Bloco II – Específicos rápido (20)', comp: { ESP: 20 } },
  { id: 'gerais', nome: 'Bloco III – Gerais (15)', comp: { ATU: 3, MAT: 7, INF: 5 } }
];

function fmtMin(min: number) {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h}h${m ? String(m).padStart(2, '0') : ''}` : `${m} min`;
}

function novoId() {
  return `sim-${Date.now().toString(36)}`;
}

export default function Simulados() {
  const banco = useBanco();
  const simulados = useStore((s) => s.simulados);
  const atual = useStore((s) => s.simuladoAtual);
  const iniciarSimulado = useStore((s) => s.iniciarSimulado);
  const descartar = useStore((s) => s.descartarSimulado);
  const navegar = useNavigate();
  const config = useStore((s) => s.configSimulado);
  const definirConfig = useStore((s) => s.definirConfigSimulado);
  const [comDiscursiva, setComDiscursiva] = useState(true);
  const [editarDist, setEditarDist] = useState(false);
  const totalDist = Object.values(config.distribuicao).reduce((a, b) => a + b, 0);
  const [materiaMini, setMateriaMini] = useState('');
  const [qtdMini, setQtdMini] = useState(10);

  const comecar = (sim: SimuladoEmAndamento) => {
    if (atual && !confirm('Há um simulado em andamento. Descartar e começar outro?')) return;
    iniciarSimulado(sim);
    navegar('/simulados/executar');
  };

  const completo = () => {
    const m = montarSimulado(banco, COMPOSICAO_OFICIAL, Math.random, config.distribuicao);
    const faltas = Object.entries(m.faltando);
    if (!m.ids.length) return alert('O banco ainda não tem questões suficientes. Importe questões em Configurações.');
    if (faltas.length && !confirm(`O banco não tem questões suficientes para a prova completa (faltam: ${faltas.map(([g, n]) => `${g} ${n}`).join(', ')}). Fazer com ${m.ids.length} questões?`)) return;
    comecar({
      id: novoId(), tipo: 'completo', nome: `Simulado completo ${formatarCurta(hoje())}`, questoes: m.ids, respostas: {},
      inicio: Date.now(), atual: 0,
      // 5 h no total (objetiva + discursiva) ou só o tempo sugerido da objetiva.
      duracaoMaxSeg: (comDiscursiva ? config.minutosTotal : config.minutosObjetiva) * 60,
      marcoDiscursivaSeg: comDiscursiva ? config.minutosObjetiva * 60 : undefined
    });
  };

  const mini = (nome: string, comp: Partial<Record<GrupoSimuladoId, number>>) => {
    const m = montarSimulado(banco, comp, Math.random, config.distribuicao);
    if (!m.ids.length) return alert('Não há questões desse bloco no banco ainda.');
    comecar({
      id: novoId(), tipo: 'mini', nome: `${nome} · ${formatarCurta(hoje())}`, questoes: m.ids, respostas: {},
      inicio: Date.now(), duracaoMaxSeg: m.ids.length * 3 * 60, atual: 0
    });
  };

  const miniMateria = () => {
    const ids = embaralhar(banco.filter((q) => q.materia === materiaMini).map((q) => q.id)).slice(0, qtdMini);
    if (!ids.length) return alert('Não há questões dessa matéria no banco.');
    const nome = edital.materias.find((m) => m.id === materiaMini)!.nome;
    comecar({ id: novoId(), tipo: 'mini', nome: `${nome} · ${formatarCurta(hoje())}`, questoes: ids, respostas: {}, inicio: Date.now(), duracaoMaxSeg: ids.length * 180, atual: 0 });
  };

  const disponiveis = Object.fromEntries(edital.gruposSimulado.map((g) => [g.id, banco.filter((q) => grupoDaQuestao(q) === g.id).length]));

  return (
    <div className="space-y-4">
      <Titulo sub="70 questões na proporção do edital, nota 0–10, regra de eliminação dos 50% nos Blocos I e II. Bloco II montado pela incidência 2023/2024.">Simulados</Titulo>

      {atual && (
        <Cartao className="border-blue-400">
          <p className="font-semibold">Simulado em andamento: {atual.nome}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">{Object.values(atual.respostas).filter(Boolean).length}/{atual.questoes.length} respondidas</p>
          <div className="mt-3 flex gap-2">
            <Botao className="flex-1" onClick={() => navegar('/simulados/executar')}>Continuar</Botao>
            <Botao variante="secundario" onClick={() => confirm('Descartar o simulado em andamento?') && descartar()}>Descartar</Botao>
          </div>
        </Cartao>
      )}

      <Cartao titulo="Simulado completo">
        <ul className="mb-3 grid grid-cols-2 gap-1 text-sm">
          {edital.gruposSimulado.map((g) => (
            <li key={g.id} className="flex justify-between rounded-lg bg-slate-50 px-2 py-1 dark:bg-slate-800">
              <span>{g.nome}</span>
              <span className={disponiveis[g.id] < g.questoes ? 'text-amber-600' : 'text-emerald-600'}>{Math.min(disponiveis[g.id], g.questoes)}/{g.questoes}</span>
            </li>
          ))}
        </ul>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 h-5 w-5" checked={comDiscursiva} onChange={(e) => setComDiscursiva(e.target.checked)} />
          <span>Prova inteira com discursiva: cronômetro de {fmtMin(config.minutosTotal)} no total, com aviso em {fmtMin(config.minutosObjetiva)} para passar à discursiva (sugestão: {fmtMin(config.minutosDiscursiva)}). Desmarcado: só a objetiva ({fmtMin(config.minutosObjetiva)}).</span>
        </label>
        <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">Bloco II: {totalDist} questões por matéria</span>
            <button className="text-sm font-medium text-blue-800 dark:text-blue-300" onClick={() => setEditarDist(!editarDist)}>{editarDist ? 'Fechar' : 'Ajustar'}</button>
          </div>
          {!editarDist ? (
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {ORDEM_BLOCO_II.map((m) => `${MATERIAS_RAIOX.find((x) => x.id === m)!.nome.replace('Direito ', '').replace('Legislação Especial + NSCGJ', 'Leg. Esp.')} ${config.distribuicao[m] ?? 0}`).join(' · ')}.
              Uma questão por faixa, em ordem crescente de artigo; Leg. Especial fecha o bloco (LEF → CNJ 354 → taxa → NSCGJ).
            </p>
          ) : (
            <div className="mt-2 space-y-2">
              {ORDEM_BLOCO_II.map((m) => (
                <label key={m} className="flex items-center justify-between gap-2">
                  <span>{MATERIAS_RAIOX.find((x) => x.id === m)!.nome}</span>
                  <input type="number" min={0} max={20} className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                    value={config.distribuicao[m] ?? 0}
                    onChange={(e) => definirConfig({ distribuicao: { ...config.distribuicao, [m]: Math.max(0, Number(e.target.value) || 0) } })} />
                </label>
              ))}
              <div className="grid grid-cols-3 gap-2">
                <Rotulo texto="Total (min)">
                  <input type="number" min={60} max={360} className={campo} value={config.minutosTotal} onChange={(e) => definirConfig({ minutosTotal: Number(e.target.value) || 300 })} />
                </Rotulo>
                <Rotulo texto="Objetiva (min)">
                  <input type="number" min={30} max={300} className={campo} value={config.minutosObjetiva} onChange={(e) => definirConfig({ minutosObjetiva: Number(e.target.value) || 200 })} />
                </Rotulo>
                <Rotulo texto="Discursiva (min)">
                  <input type="number" min={0} max={180} className={campo} value={config.minutosDiscursiva} onChange={(e) => definirConfig({ minutosDiscursiva: Number(e.target.value) || 0 })} />
                </Rotulo>
              </div>
              {totalDist !== 40 && <p className="text-xs text-amber-700 dark:text-amber-400">A soma está em {totalDist}; na prova são 40. O simulado completo reparte as 40 proporcionalmente.</p>}
              <Botao variante="secundario" onClick={() => definirConfig({ distribuicao: { ...DISTRIBUICAO_PADRAO }, minutosTotal: 300, minutosObjetiva: 200, minutosDiscursiva: 80 })}>Voltar ao padrão (projeção 2026)</Botao>
            </div>
          )}
        </div>
        <Botao className="mt-3 w-full" onClick={completo}>Começar simulado completo</Botao>
      </Cartao>

      <Cartao titulo="Minissimulados">
        <div className="grid gap-2 sm:grid-cols-2">
          {MINIS.map((m) => <Botao key={m.id} variante="secundario" onClick={() => mini(m.nome, m.comp)}>{m.nome}</Botao>)}
        </div>
        <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
          <Rotulo texto="Por matéria">
            <select className={campo} value={materiaMini} onChange={(e) => setMateriaMini(e.target.value)}>
              <option value="">Escolha…</option>
              {edital.materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select>
          </Rotulo>
          <Rotulo texto="Qtd.">
            <select className={campo} value={qtdMini} onChange={(e) => setQtdMini(Number(e.target.value))}>
              {[5, 10, 20].map((n) => <option key={n}>{n}</option>)}
            </select>
          </Rotulo>
        </div>
        <Botao variante="secundario" className="mt-2 w-full" disabled={!materiaMini} onClick={miniMateria}>Começar minissimulado da matéria</Botao>
        <p className="mt-2 text-xs text-slate-500">Cronômetro dos minissimulados: 3 min por questão (ritmo da prova: 70 questões em 3h20).</p>
      </Cartao>

      <Cartao titulo="Histórico">
        {simulados.length ? (
          <>
            <GraficoNotas simulados={simulados} />
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {[...simulados].reverse().map((s) => (
                <li key={s.id}>
                  <Link to={`/simulados/resultado/${s.id}`} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span className="min-w-0 truncate">{s.nome}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <b>{s.nota.toFixed(2)}</b>
                      <Selo tom={s.habilitado ? 'verde' : 'vermelho'}>{s.habilitado ? 'habilitado' : 'eliminado'}</Selo>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <Vazio>Nenhum simulado feito ainda.</Vazio>
        )}
      </Cartao>
    </div>
  );
}

/** Gráfico de linha simples em SVG: notas (0–10) ao longo do tempo, com a linha de corte 5,0. */
function GraficoNotas({ simulados }: { simulados: ResultadoSimulado[] }) {
  const W = 320, H = 140, P = 24;
  const pts = simulados.slice(-15);
  const x = (i: number) => (pts.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (pts.length - 1));
  const y = (n: number) => H - P - (n / 10) * (H - 2 * P);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Evolução das notas dos simulados">
      {[0, 5, 10].map((n) => (
        <g key={n}>
          <line x1={P} x2={W - P} y1={y(n)} y2={y(n)} className={n === 5 ? 'stroke-red-400' : 'stroke-slate-200 dark:stroke-slate-700'} strokeDasharray={n === 5 ? '4 3' : undefined} />
          <text x={4} y={y(n) + 4} className="fill-slate-500 text-[10px]">{n}</text>
        </g>
      ))}
      <polyline fill="none" strokeWidth={2.5} className="stroke-blue-700 dark:stroke-blue-400" points={pts.map((s, i) => `${x(i)},${y(s.nota)}`).join(' ')} />
      {pts.map((s, i) => (
        <circle key={s.id} cx={x(i)} cy={y(s.nota)} r={4} className={s.habilitado ? 'fill-emerald-600' : 'fill-red-600'}>
          <title>{`${s.nome}: ${s.nota.toFixed(2)}`}</title>
        </circle>
      ))}
    </svg>
  );
}
