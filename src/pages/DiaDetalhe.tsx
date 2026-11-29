import { useState } from 'react';
import { confirmar } from '../components/Dialogo';
import { Link, useParams } from 'react-router-dom';
import { SessaoItem } from '../components/SessaoItem';
import { Botao, Cartao, Selo, Titulo, campo } from '../components/ui';
import { formatarData, somarDias } from '../lib/datas';
import { useStore } from '../store/store';
import { ROTULO_DIA } from './Cronograma';

export default function DiaDetalhe() {
  const { data = '' } = useParams();
  // key = data: ao navegar entre dias, o estado local (anotações) é recriado.
  return <ConteudoDia key={data} data={data} />;
}

function ConteudoDia({ data }: { data: string }) {
  const dia = useStore((s) => s.plano.find((d) => d.data === data));
  const temAnterior = useStore((s) => s.plano.some((d) => d.data === somarDias(data, -1)));
  const temProximo = useStore((s) => s.plano.some((d) => d.data === somarDias(data, 1)));
  const marcarDia = useStore((s) => s.marcarDia);
  const atualizarDia = useStore((s) => s.atualizarDia);
  const adiar = useStore((s) => s.adiar);
  const [notas, setNotas] = useState(dia?.anotacoes ?? '');
  const [msg, setMsg] = useState('');

  if (!dia) return <div><Titulo voltar="/cronograma">Dia não encontrado</Titulo></div>;
  const r = ROTULO_DIA[dia.tipo];

  const onAdiar = async () => {
    if (!await confirmar('Adiar este dia? O conteúdo dele e dos próximos dias de estudo anda uma posição para frente (revisões e simulados não mudam). O último conteúdo antes da reta final é descartado.')) return;
    const desc = adiar(dia.data);
    setMsg(desc ? `Remanejado. Conteúdo descartado do fim do período regular: "${desc}".` : 'Remanejado.');
  };

  return (
    <div className="space-y-4">
      <Titulo voltar="/cronograma" sub={formatarData(dia.data)}>
        <span className="mr-2 align-middle"><Selo tom={r.tom}>{r.txt}</Selo></span>
        {dia.titulo}
      </Titulo>

      <div className="flex justify-between text-sm">
        {temAnterior ? <Link className="font-medium text-blue-800 dark:text-blue-300" to={`/cronograma/${somarDias(data, -1)}`}>← Dia anterior</Link> : <span />}
        {temProximo ? <Link className="font-medium text-blue-800 dark:text-blue-300" to={`/cronograma/${somarDias(data, 1)}`}>Próximo dia →</Link> : <span />}
      </div>

      <Cartao titulo="Sessões">
        <ul className="space-y-2">{dia.sessoes.map((s) => <SessaoItem key={s.id} dia={dia} s={s} editavel />)}</ul>
      </Cartao>

      <Cartao titulo="Anotações do dia">
        <textarea
          className={campo}
          rows={5}
          placeholder="Dúvidas, pontos para revisar, resumo do que aprendeu…"
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          onBlur={() => atualizarDia(dia.data, { anotacoes: notas })}
        />
      </Cartao>

      <div className="flex flex-col gap-2 sm:flex-row">
        {dia.feito ? (
          <Botao variante="secundario" className="flex-1" onClick={() => marcarDia(dia.data, false)}>✓ Concluído – desfazer</Botao>
        ) : (
          <Botao variante="sucesso" className="flex-1" onClick={() => marcarDia(dia.data, true)}>Marcar dia como feito</Botao>
        )}
        {dia.tipo === 'estudo' && !dia.feito && (
          <Botao variante="secundario" className="flex-1" onClick={onAdiar}>Adiar e remanejar</Botao>
        )}
      </div>
      {msg && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{msg}</p>}
    </div>
  );
}
