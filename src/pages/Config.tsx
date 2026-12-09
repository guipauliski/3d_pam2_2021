import { useRef, useState } from 'react';
import { aplicarTema, lerTema, type Tema } from '../components/Layout';
import { Botao, Cartao, Titulo, baixarArquivo, campo, cx, lerArquivo } from '../components/ui';
import { hoje } from '../lib/datas';
import { edital } from '../lib/edital';
import { lerChave, mensagemDeErro, perguntarTutor, salvarChave } from '../lib/ia';
import { importarFlashcardsTexto, importarQuestoesTexto } from '../lib/importacao';
import { QUESTOES_EXEMPLO, extrairDados, useStore, type Dados } from '../store/store';

const MODELO_CSV_QUESTOES =
  'id;bloco;materia;topico;dispositivos;enunciado;A;B;C;D;E;gabarito;explicacao_conceito;explicacao_raciocinio;A_texto_legal;A_comentario;B_texto_legal;B_comentario;C_texto_legal;C_comentario;D_texto_legal;D_comentario;E_texto_legal;E_comentario;dificuldade;origem\n' +
  'minha-001;II;processo_civil;cpc-13;cpc:252;"Enunciado aqui";"Alt A";"Alt B";"Alt C";"Alt D";"Alt E";B;"Conceito";"Raciocínio";"Trecho legal A";"Por que A";"Trecho legal B";"Por que B";"Trecho legal C";"Por que C";"Trecho legal D";"Por que D";"Trecho legal E";"Por que E";media;autoral estilo VUNESP\n';

export default function Config() {
  const [tema, setTema] = useState<Tema>(lerTema());
  const [msg, setMsg] = useState<{ txt: string; erro?: boolean }>();
  const [colado, setColado] = useState('');
  const [chave, setChave] = useState(lerChave());
  const [testando, setTestando] = useState(false);
  const questoesImportadas = useStore((s) => s.questoesImportadas);
  const ocultarExemplos = useStore((s) => s.ocultarExemplos);
  const definirOcultar = useStore((s) => s.definirOcultarExemplos);
  const importarQuestoes = useStore((s) => s.importarQuestoes);
  const importarFlashcards = useStore((s) => s.importarFlashcards);
  const restaurar = useStore((s) => s.restaurarBackup);
  const gerarPlano = useStore((s) => s.gerarPlano);
  const apagarTudo = useStore((s) => s.apagarTudo);
  const refBackup = useRef<HTMLInputElement>(null);
  const refQuestoes = useRef<HTMLInputElement>(null);
  const refCartoes = useRef<HTMLInputElement>(null);

  const trocarTema = (t: Tema) => { setTema(t); aplicarTema(t); };

  const guardarChave = async () => {
    salvarChave(chave);
    if (!chave.trim()) return setMsg({ txt: 'Chave removida deste aparelho. O tutor IA fica desligado.' });
    setTestando(true);
    try {
      await perguntarTutor([{ papel: 'user', texto: 'Responda apenas: ok' }], '', () => {});
      setMsg({ txt: 'Chave salva e testada. O tutor IA está ligado (Mais → Tutor IA, e nas questões e na lei seca).' });
    } catch (e) {
      setMsg({ txt: `Chave salva, mas o teste falhou: ${mensagemDeErro(e)}`, erro: true });
    } finally {
      setTestando(false);
    }
  };

  const exportar = () => {
    const dados = extrairDados(useStore.getState());
    baixarArquivo(`backup-oj-tjsp-${hoje()}.json`, JSON.stringify({ app: 'oj-tjsp', exportadoEm: new Date().toISOString(), dados }, null, 2));
    setMsg({ txt: 'Backup baixado. Guarde o arquivo (Drive, e-mail, WhatsApp para você mesmo).' });
  };

  const importarBackup = async (f?: File) => {
    if (!f) return;
    try {
      const j = JSON.parse(await lerArquivo(f));
      const dados: Partial<Dados> = j?.dados ?? j;
      if (!Array.isArray(dados.plano)) throw new Error('arquivo não parece um backup desta plataforma');
      if (!confirm('Restaurar este backup? Os dados atuais deste aparelho serão substituídos.')) return;
      restaurar(dados);
      setMsg({ txt: `Backup restaurado (${dados.plano.length} dias de cronograma).` });
    } catch (e) {
      setMsg({ txt: `Não foi possível restaurar: ${(e as Error).message}`, erro: true });
    }
  };

  const processarQuestoes = (texto: string, nome = '') => {
    const r = importarQuestoesTexto(texto, nome);
    if (r.itens.length) importarQuestoes(r.itens);
    setMsg({
      txt: `${r.itens.length} questão(ões) importada(s).${r.erros.length ? ` ${r.erros.length} com erro:\n• ${r.erros.slice(0, 8).join('\n• ')}` : ''}`,
      erro: r.erros.length > 0 && !r.itens.length
    });
  };

  const processarCartoes = async (f?: File) => {
    if (!f) return;
    const r = importarFlashcardsTexto(await lerArquivo(f), f.name);
    const n = importarFlashcards(r.itens);
    setMsg({ txt: `${n} flashcard(s) importado(s).${r.erros.length ? ` Erros: ${r.erros.slice(0, 5).join('; ')}` : ''}`, erro: !n && r.erros.length > 0 });
  };

  return (
    <div className="space-y-4">
      <Titulo>Configurações</Titulo>

      {msg && (
        <div className={cx('texto-pre rounded-xl p-3 text-sm', msg.erro ? 'bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200' : 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200')}>
          {msg.txt}
        </div>
      )}

      <Cartao titulo="Aparência">
        <div className="grid grid-cols-3 gap-2">
          {(['claro', 'escuro', 'sistema'] as Tema[]).map((t) => (
            <Botao key={t} variante={tema === t ? 'primario' : 'secundario'} onClick={() => trocarTema(t)}>
              {{ claro: '☀️ Claro', escuro: '🌙 Escuro', sistema: '📱 Sistema' }[t]}
            </Botao>
          ))}
        </div>
      </Cartao>

      <Cartao titulo="Tutor IA (opcional)">
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
          Liga o tutor com IA (Claude): tirar dúvidas, explicar questões e gerar questões a partir da lei seca que você colou.
          Crie uma chave em <b>platform.claude.com</b> (o uso é cobrado na sua conta da API, à parte da assinatura do Claude).
          A chave fica <b>só neste aparelho</b>, não vai para o backup e é enviada apenas para a API da Anthropic. Não use este recurso em aparelho compartilhado.
        </p>
        <input className={campo} type="password" autoComplete="off" placeholder="sk-ant-…" value={chave} onChange={(e) => setChave(e.target.value)} />
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Botao onClick={guardarChave} disabled={testando}>{testando ? 'Testando…' : 'Salvar e testar'}</Botao>
          <Botao variante="secundario" onClick={() => { setChave(''); salvarChave(''); setMsg({ txt: 'Chave removida deste aparelho.' }); }}>Remover chave</Botao>
        </div>
      </Cartao>

      <Cartao titulo="Backup do progresso">
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
          Tudo fica salvo só neste aparelho. Faça backup toda semana e antes de trocar de celular ou limpar o navegador.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Botao onClick={exportar}>⬇ Exportar backup (JSON)</Botao>
          <Botao variante="secundario" onClick={() => refBackup.current?.click()}>⬆ Restaurar backup</Botao>
        </div>
        <input ref={refBackup} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { importarBackup(e.target.files?.[0]); e.target.value = ''; }} />
      </Cartao>

      <Cartao titulo="Importar questões">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Arquivo JSON (lista de questões no formato do README) ou CSV com ";". Questões com o mesmo <code>id</code> são substituídas.
          Banco atual: {questoesImportadas.length} importada(s) + {ocultarExemplos ? 0 : QUESTOES_EXEMPLO.length} de exemplo.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Botao onClick={() => refQuestoes.current?.click()}>Escolher arquivo</Botao>
          <Botao variante="secundario" onClick={() => baixarArquivo('modelo-questoes.json', JSON.stringify([QUESTOES_EXEMPLO[0]], null, 2))}>Modelo JSON</Botao>
          <Botao variante="secundario" onClick={() => baixarArquivo('modelo-questoes.csv', '﻿' + MODELO_CSV_QUESTOES, 'text/csv')}>Modelo CSV</Botao>
          <Botao variante="secundario" onClick={() => baixarArquivo('materias-e-topicos.json', JSON.stringify(edital.topicos.map((t) => ({ materia: t.materia, topico: t.id, nome: t.nome })), null, 2))}>Lista de matérias/tópicos</Botao>
        </div>
        <input ref={refQuestoes} type="file" accept=".json,.csv,application/json,text/csv" className="hidden"
          onChange={async (e) => { const f = e.target.files?.[0]; if (f) processarQuestoes(await lerArquivo(f), f.name); e.target.value = ''; }} />
        <textarea className={cx(campo, 'mt-3 font-mono text-xs')} rows={4} placeholder="…ou cole aqui o JSON gerado pelo Claude" value={colado} onChange={(e) => setColado(e.target.value)} />
        <Botao variante="secundario" className="mt-2 w-full" disabled={!colado.trim()} onClick={() => { processarQuestoes(colado); setColado(''); }}>Importar texto colado</Botao>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={ocultarExemplos} onChange={(e) => definirOcultar(e.target.checked)} />
          Ocultar as questões de exemplo
        </label>
      </Cartao>

      <Cartao titulo="Importar flashcards">
        <p className="text-sm text-slate-600 dark:text-slate-400">JSON <code>[{'{'}"frente": "...", "verso": "..."{'}'}]</code> ou CSV com colunas <code>frente;verso</code> (opcional <code>materia</code>).</p>
        <Botao className="mt-3 w-full" onClick={() => refCartoes.current?.click()}>Escolher arquivo</Botao>
        <input ref={refCartoes} type="file" accept=".json,.csv" className="hidden" onChange={(e) => { processarCartoes(e.target.files?.[0]); e.target.value = ''; }} />
      </Cartao>

      <Cartao titulo="Cronograma">
        <p className="text-sm text-slate-600 dark:text-slate-400">Gera de novo o cronograma de {edital.concurso.inicioCronograma.split('-').reverse().join('/')} a {edital.concurso.fimCronograma.split('-').reverse().join('/')}. Dias marcados, links e anotações do cronograma atual serão perdidos.</p>
        <Botao variante="secundario" className="mt-3 w-full" onClick={() => confirm('Gerar o cronograma de novo? Marcações, links de vídeo e anotações dos dias serão perdidos.') && (gerarPlano(), setMsg({ txt: 'Cronograma gerado de novo.' }))}>
          Gerar cronograma novamente
        </Botao>
      </Cartao>

      <Cartao titulo="Zona de perigo">
        <Botao variante="perigo" className="w-full" onClick={() => confirm('Apagar TODOS os dados deste aparelho? Faça um backup antes.') && confirm('Tem certeza? Não dá para desfazer.') && (apagarTudo(), setMsg({ txt: 'Dados apagados.' }))}>
          Apagar todos os dados
        </Botao>
      </Cartao>

      <Cartao titulo="Sobre o concurso">
        <dl className="space-y-1 text-sm">
          {[
            ['Edital', `${edital.concurso.edital} – ${edital.concurso.banca}`], ['Cargo', edital.concurso.cargo], ['Inscrições', edital.concurso.inscricoes],
            ['Prova', `14/03/2027 – ${edital.concurso.periodoProva}`], ['Gabarito', edital.concurso.gabarito], ['Validade', edital.concurso.validade]
          ].map(([k, v]) => <div key={k}><dt className="inline font-semibold">{k}: </dt><dd className="inline">{v}</dd></div>)}
        </dl>
        <p className="mt-3 text-xs text-slate-500">Plataforma pessoal de estudos. Os dados do edital estão em <code>src/data/edital.json</code>. Confira sempre o edital e os textos oficiais.</p>
      </Cartao>
    </div>
  );
}
