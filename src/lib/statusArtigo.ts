import type { StatusArtigo } from './types';

export const STATUS: { id: StatusArtigo; rotulo: string; cls: string }[] = [
  { id: 'nao_lido', rotulo: 'Não lido', cls: 'bg-slate-600 text-white' },
  { id: 'lido', rotulo: 'Lido', cls: 'bg-blue-700 text-white' },
  { id: 'revisado', rotulo: 'Revisado', cls: 'bg-violet-700 text-white' },
  { id: 'dominado', rotulo: 'Dominado', cls: 'bg-emerald-600 text-white' }
];
