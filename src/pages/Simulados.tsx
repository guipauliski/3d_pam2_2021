import { useState } from 'react';
import { avisar, confirmar } from '../components/Dialogo';
import { Link, useNavigate } from 'react-router-dom';
import { Botao, Cartao, Rotulo, Selo, Titulo, Vazio, campo } from '../components/ui';
import { formatarCurta, hoje } from '../lib/datas';
import { edital } from '../lib/edital';
import { COMPOSICAO_OFICIAL, embaralhar, grupoDaQuestao, montarSimulado } from '../lib/simulado';
import type { GrupoSimuladoId, ResultadoSimulado } from '../lib/types';
import { useBanco, useStore, type SimuladoEmAndamento } from '../store/store';

const MINIS: { id: string; nome: string; comp: Partial<Record<GrupoSimuladoId, number>> }[] = [
  { id: 'pt', nome: 'Bloco I – Português (15)', comp: { PT: 15 } },
  { id: 'esp', nome: 'Bloco II – Específicos (40)', comp: { ESP: 40 } },
  { id: 'esp20', nome: 'Bloco II – Específicos rápido (20)', comp: { ESP: 20 } },
  { id: 'gerais', nome: 'Bloco III – Gerais (15)', comp: { ATU: 3, MAT: 7, INF: 5 } }
];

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
  const [reservarDiscursiva, setReservarDiscursiva] = useState(true);
  const [materiaMini, setMateriaMini] = useState('');
  const [qtdMini, setQtdMini] = useState(10);

  const comecar = async (sim: SimuladoEmAndamento) => {
    if (atual && !await confirmar('Há um simulado em andamento. Descartar e começar outro?')) return;
    iniciarSimulado(sim);
    navegar('/simulados/executar');
  };

  const completo = async () => {
    const m = montarSimulado(banco, COMPOSICAO_OFICIAL);
    const faltas = Object.entries(m.faltando);
    if (!m.ids.length) return void avisar('O banco ainda não tem questões suficientes. Importe questões em Configurações.');
    if (faltas.length && !await confirmar(`O banco não tem questões suficientes para a prova completa (faltam: ${faltas.map(([g, n]) => `${g} ${n}`).join(', ')}). Fazer com ${m.ids.length} questões?`)) return;
    comecar({
      id: novoId(), tipo: 'completo', nome: `Simulado completo ${formatarCurta(hoje())}`, questoes: m.ids, respostas: {},
      inicio: Date.now(), duracaoMaxSeg: (reservarDiscursiva ? 3.5 : 5) * 3600, atual: 0
    });
  };

  const mini = (nome: string, comp: Partial<Record<GrupoSimuladoId, number>>) => {
    const m = montarSimulado(banco, comp);
    if (!m.ids.length) return void avisar('Não há questões desse bloco no banco ainda.');
    comecar({
      id: novoId(), tipo: 'mini', nome: `${nome} · ${formatarCurta(hoje())}`, questoes: m.ids, respostas: {},
      inicio: Date.now(), duracaoMaxSeg: m.ids.length * 3 * 60, atual: 0
    });
  };

  const miniMateria = () => {
    const ids = embaralhar(banco.filter((q) => q.materia === materiaMini).map((q) => q.id)).slice(0, qtdMini);
    if (!ids.length) return void avisar('Não há questões dessa matéria no banco.');
    const nome = edital.materias.find((m) => m.id === materiaMini)!.nome;
    comecar({ id: novoId(), tipo: 'mini', nome: `${nome} · ${formatarCurta(hoje())}`, questoes: ids, respostas: {}, inicio: Date.now(), duracaoMaxSeg: ids.length * 180, atual: 0 });
  };

  const disponiveis = Object.fromEntries(edital.gruposSimulado.map((g) => [g.id, banco.filter((q) => grupoDaQuestao(q) === g.id).length]));

  return (
    <div className="space-y-4">
      <Titulo sub="70 questões na proporção do edital, nota 0–10, regra de eliminação dos 50% nos Blocos I e II.">Simulados</Titulo>

      {atual && (
        <Cartao className="border-blue-400">
          <p className="font-semibold">Simulado em andamento: {atual.nome}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">{Object.values(atual.respostas).filter(Boolean).length}/{atual.questoes.length} respondidas</p>
          <div className="mt-3 flex gap-2">
            <Botao className="flex-1" onClick={() => navegar('/simulados/executar')}>Continuar</Botao>
            <Botao variante="secundario" onClick={async () => { if (await confirmar('Descartar o simulado em andamento?', true)) descartar(); }}>Descartar</Botao>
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
          <input type="checkbox" className="mt-0.5 h-5 w-5" checked={reservarDiscursiva} onChange={(e) => setReservarDiscursiva(e.target.checked)} />
          Reservar ~1h30 para a discursiva (cronômetro da objetiva: 3h30 em vez de 5 h)
        </label>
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
        <p className="mt-2 text-xs text-slate-500">Cronômetro dos minissimulados: 3 min por questão (ritmo da prova: 70 questões em ~3h30).</p>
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
