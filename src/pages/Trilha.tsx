import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Barra, COR_FUNDO, Cartao, Selo, Titulo, cx } from '../components/ui';
import { ROTULO_ACAO, ROTULO_NIVEL, linkDaAcao, proximosPassos, trilhaCompleta, type DominioTopico, type Nivel } from '../lib/dominio';
import { edital, materiaPorId } from '../lib/edital';
import { useBanco, useStore } from '../store/store';

const TOM: Record<Nivel, 'cinza' | 'amarelo' | 'azul' | 'verde'> = { iniciar: 'cinza', em_progresso: 'amarelo', consolidando: 'azul', dominado: 'verde' };

export function useTrilha(): DominioTopico[] {
  const plano = useStore((s) => s.plano);
  const artigos = useStore((s) => s.artigos);
  const extras = useStore((s) => s.extras);
  const tentativas = useStore((s) => s.tentativas);
  const banco = useBanco();
  return useMemo(() => trilhaCompleta({ plano, artigos, extras, tentativas, banco }), [plano, artigos, extras, tentativas, banco]);
}

export default function Trilha() {
  const trilha = useTrilha();
  const plano = useStore((s) => s.plano);
  const passos = proximosPassos(trilha, 5);
  const [materia, setMateria] = useState('');
  const contagem = (n: Nivel) => trilha.filter((d) => d.nivel === n).length;
  const media = trilha.length ? Math.round(trilha.reduce((a, d) => a + d.pontuacao, 0) / trilha.length) : 0;

  return (
    <div className="space-y-4">
      <Titulo voltar="/mais" sub="Domínio de cada tópico do edital, calculado com o que você já fez: cronograma, lei seca e questões.">Trilha de domínio</Titulo>

      <Cartao>
        <div className="mb-2 flex items-end justify-between">
          <p className="text-3xl font-bold">{media}<span className="text-base font-normal text-slate-500">/100</span></p>
          <p className="text-right text-xs text-slate-500">domínio médio do edital</p>
        </div>
        <Barra valor={media} />
        <div className="mt-3 grid grid-cols-4 gap-1 text-center text-xs">
          {(['iniciar', 'em_progresso', 'consolidando', 'dominado'] as Nivel[]).map((n) => (
            <div key={n}><p className="text-lg font-bold">{contagem(n)}</p><p className="text-slate-500">{ROTULO_NIVEL[n]}</p></div>
          ))}
        </div>
      </Cartao>

      <Cartao titulo="Próximos passos">
        {passos.length ? (
          <ol className="space-y-2">
            {passos.map((d, i) => (
              <li key={d.topico.id}>
                <Link to={linkDaAcao(d, plano)} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-800 text-sm font-bold text-white">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-slate-500">{materiaPorId[d.topico.materia]?.nome}</span>
                    <span className="block font-medium leading-snug">{d.topico.nome}</span>
                    <span className="block text-sm text-blue-800 dark:text-blue-300">{ROTULO_ACAO[d.acao]} →</span>
                  </span>
                  <span className="text-sm font-semibold">{d.pontuacao}</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : <p className="text-sm">Todos os tópicos estão dominados. Mantenha a revisão em dia! 🎉</p>}
        <p className="mt-3 text-xs text-slate-500">A ordem considera o peso da matéria, os tópicos prioritários e os blocos eliminatórios.</p>
      </Cartao>

      <div className="flex gap-1 overflow-x-auto">
        {[{ id: '', nome: 'Todas' }, ...edital.materias].map((m) => (
          <button key={m.id} onClick={() => setMateria(m.id)}
            className={cx('min-h-[36px] whitespace-nowrap rounded-full px-3 text-sm', materia === m.id ? 'bg-blue-800 text-white' : 'bg-slate-200 dark:bg-slate-800')}>
            {m.nome}
          </button>
        ))}
      </div>

      {edital.materias.filter((m) => !materia || m.id === materia).map((m) => (
        <Cartao key={m.id} titulo={m.nome}>
          <ul className="space-y-3">
            {trilha.filter((d) => d.topico.materia === m.id).map((d) => (
              <li key={d.topico.id}>
                <Link to={linkDaAcao(d, plano)} className="block">
                  <div className="mb-1 flex items-start justify-between gap-2 text-sm">
                    <span className="leading-snug">{d.topico.nome} {d.topico.prioridade && <Selo tom="amarelo">prioridade</Selo>}</span>
                    <Selo tom={TOM[d.nivel]}>{d.pontuacao}</Selo>
                  </div>
                  <Barra valor={d.pontuacao} cor={COR_FUNDO[m.cor]} />
                  <p className="mt-1 text-xs text-slate-500">
                    {d.coberto ? '✓ teoria' : '○ teoria'}
                    {d.artigos ? ` · lei ${d.leitura}%` : ''}
                    {` · ${d.respondidas ? `${d.acerto}% em ${d.respondidas} q.` : d.questoesNoBanco ? `${d.questoesNoBanco} q. no banco` : 'sem questões no banco'}`}
                    {` · ${ROTULO_ACAO[d.acao]}`}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </Cartao>
      ))}

      <p className="text-xs text-slate-500">
        Como é calculado: teoria concluída no cronograma (20%), lei seca lida/revisada/dominada (35%) e acerto nas questões do tópico (45%; conta por completo a partir de 5 questões).
        Em tópicos sem artigos de lei: teoria 30% e questões 70%.
      </p>
    </div>
  );
}
