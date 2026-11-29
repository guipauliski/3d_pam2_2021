// Diálogos de confirmação/aviso desenhados na própria página.
// (alert/confirm nativos não funcionam em todos os visualizadores, então usamos estes.)
import { create } from 'zustand';
import { Botao } from './ui';

interface Pedido { id: number; texto: string; tipo: 'confirmar' | 'avisar'; perigo?: boolean; resolver: (ok: boolean) => void }

const useDialogos = create<{ fila: Pedido[] }>(() => ({ fila: [] }));
let seq = 0;

function abrir(texto: string, tipo: Pedido['tipo'], perigo?: boolean): Promise<boolean> {
  return new Promise((resolver) => {
    useDialogos.setState((s) => ({ fila: [...s.fila, { id: ++seq, texto, tipo, perigo, resolver }] }));
  });
}

export const confirmar = (texto: string, perigo = false) => abrir(texto, 'confirmar', perigo);
export const avisar = (texto: string) => abrir(texto, 'avisar').then(() => undefined);

export function Dialogos() {
  const atual = useDialogos((s) => s.fila[0]);
  if (!atual) return null;
  const fechar = (ok: boolean) => {
    useDialogos.setState((s) => ({ fila: s.fila.slice(1) }));
    atual.resolver(ok);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 sm:items-center" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        <p className="texto-pre text-base">{atual.texto}</p>
        <div className="mt-5 flex gap-2">
          {atual.tipo === 'confirmar' && <Botao variante="secundario" className="flex-1" onClick={() => fechar(false)}>Cancelar</Botao>}
          <Botao autoFocus variante={atual.perigo ? 'perigo' : 'primario'} className="flex-1" onClick={() => fechar(true)}>
            {atual.tipo === 'confirmar' ? 'Confirmar' : 'OK'}
          </Botao>
        </div>
      </div>
    </div>
  );
}
