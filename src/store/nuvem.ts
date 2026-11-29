// Armazenamento dos dados.
// - Sempre: cópia local no IndexedDB do aparelho (ou localStorage, se o IndexedDB falhar).
// - Quando aberto como Artifact no claude.ai: também salva na conta do usuário, em documentos
//   privados (data/users/<id>/...), para não perder o progresso ao trocar de aparelho.
//   O estado é um JSON grande; é dividido em partes de até ~80 mil caracteres (limite de 256 KiB por documento).
import { del, get, set } from 'idb-keyval';
import type { StateStorage } from 'zustand/middleware';

type DocRef = { get(): Promise<{ exists: boolean; data(): Record<string, unknown> | undefined }>; set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> };
type Db = { doc(path: string): DocRef };
type ClaudeGlobal = { use(nome: string): Promise<unknown> };

const TAM_PARTE = 80_000;

export type StatusNuvem = 'local' | 'conectando' | 'sincronizado' | 'salvando' | 'erro';
let status: StatusNuvem = 'local';
const ouvintes = new Set<(s: StatusNuvem) => void>();
function setStatus(s: StatusNuvem) { status = s; ouvintes.forEach((f) => f(s)); }
export function statusNuvem() { return status; }
export function ouvirStatus(f: (s: StatusNuvem) => void) { ouvintes.add(f); return () => ouvintes.delete(f); }

let conexao: Promise<{ db: Db; base: string } | null> | null = null;

function conectar(): Promise<{ db: Db; base: string } | null> {
  if (conexao) return conexao;
  const claude = (globalThis as unknown as { claude?: ClaudeGlobal }).claude;
  if (!claude?.use) return (conexao = Promise.resolve(null));
  setStatus('conectando');
  conexao = (async () => {
    try {
      const limite = new Promise<null>((ok) => setTimeout(() => ok(null), 10_000));
      const [db, user] = await Promise.race([Promise.all([claude.use('db'), claude.use('user')]), limite.then(() => [null, null])]) as [Db | null, { id(): Promise<string | null> } | null];
      if (!db || !user?.id) { setStatus('local'); return null; }
      const uid = await user.id();
      if (!uid) { setStatus('local'); return null; }
      setStatus('sincronizado');
      return { db, base: `data/users/${uid}` };
    } catch {
      setStatus('local');
      return null;
    }
  })();
  return conexao;
}

async function lerNuvem(chave: string): Promise<string | null> {
  const c = await conectar();
  if (!c) return null;
  try {
    const meta = await c.db.doc(`${c.base}/${chave}`).get();
    if (!meta.exists) return null;
    const n = Number(meta.data()?.partes ?? 0);
    const partes = await Promise.all(Array.from({ length: n }, (_, i) => c.db.doc(`${c.base}/${chave}-p${i}`).get()));
    if (partes.some((p) => !p.exists)) return null;
    const texto = partes.map((p) => String(p.data()?.t ?? '')).join('');
    ultimoEnviado = partesDe(texto);
    return texto;
  } catch {
    setStatus('erro');
    return null;
  }
}

function partesDe(texto: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < texto.length; i += TAM_PARTE) out.push(texto.slice(i, i + TAM_PARTE));
  return out.length ? out : [''];
}

let ultimoEnviado: string[] = [];
let pendente: { chave: string; valor: string } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let fila: Promise<void> = Promise.resolve();

async function enviar(chave: string, valor: string) {
  const c = await conectar();
  if (!c) return;
  setStatus('salvando');
  try {
    const partes = partesDe(valor);
    // Uma escrita por vez; só as partes que mudaram.
    for (let i = 0; i < partes.length; i++) {
      if (ultimoEnviado[i] !== partes[i]) await c.db.doc(`${c.base}/${chave}-p${i}`).set({ t: partes[i] });
    }
    await c.db.doc(`${c.base}/${chave}`).set({ partes: partes.length, atualizadoEm: new Date().toISOString() });
    for (let i = partes.length; i < ultimoEnviado.length; i++) await c.db.doc(`${c.base}/${chave}-p${i}`).delete().catch(() => undefined);
    ultimoEnviado = partes;
    setStatus('sincronizado');
  } catch {
    setStatus('erro');
  }
}

function agendar(chave: string, valor: string) {
  pendente = { chave, valor };
  clearTimeout(timer);
  timer = setTimeout(descarregar, 2000);
}

/** Envia imediatamente o que estiver pendente (usado ao sair da página). */
export function descarregar() {
  clearTimeout(timer);
  const p = pendente;
  pendente = null;
  if (p) fila = fila.then(() => enviar(p.chave, p.valor));
  return fila;
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void descarregar(); });
}

export const armazenamento: StateStorage = {
  getItem: async (k) => {
    const nuvem = await lerNuvem(k);
    if (nuvem !== null) return nuvem;
    try { return (await get(k)) ?? null; } catch { try { return localStorage.getItem(k); } catch { return null; } }
  },
  setItem: async (k, v) => {
    try { await set(k, v); } catch { try { localStorage.setItem(k, v); } catch { /* sem armazenamento local */ } }
    if (await conectar()) agendar(k, v);
  },
  removeItem: async (k) => {
    try { await del(k); } catch { try { localStorage.removeItem(k); } catch { /* ignore */ } }
  }
};

/** Oferece um arquivo ao usuário. No Artifact usa a capacidade "downloads"; fora dele, um link de download. */
export async function salvarArquivo(nome: string, conteudo: string, tipo = 'application/json'): Promise<boolean> {
  const claude = (globalThis as unknown as { claude?: ClaudeGlobal }).claude;
  if (claude?.use) {
    try {
      const d = (await claude.use('downloads')) as { save(o: { filename: string; data: string | Blob }): Promise<unknown> } | null;
      if (d) { await d.save({ filename: nome, data: new Blob([conteudo], { type: tipo }) }); return true; }
    } catch { return false; }
    return false;
  }
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement('a');
  a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
