import { useEffect, useRef, useState } from 'react';
import { confirmar } from '../components/Dialogo';
import { aplicarTema, lerTema, type Tema } from '../components/Layout';
import { Botao, Cartao, Titulo, campo, cx, lerArquivo } from '../components/ui';
import { hoje } from '../lib/datas';
import { edital } from '../lib/edital';
import { importarFlashcardsTexto, importarQuestoesTexto } from '../lib/importacao';
import { ouvirStatus, salvarArquivo, statusNuvem, type StatusNuvem } from '../store/nuvem';
import { QUESTOES_EXEMPLO, extrairDados, useStore, type Dados } from '../store/store';

const MODELO_CSV_QUESTOES =
  'id;bloco;materia;topico;dispositivos;enunciado;A;B;C;D;E;gabarito;explicacao_conceito;explicacao_raciocinio;A_texto_legal;A_comentario;B_texto_legal;B_comentario;C_texto_legal;C_comentario;D_texto_legal;D_comentario;E_texto_legal;E_comentario;dificuldade;origem\n' +
  'minha-001;II;processo_civil;cpc-13;cpc:252;"Enunciado aqui";"Alt A";"Alt B";"Alt C";"Alt D";"Alt E";B;"Conceito";"Raciocínio";"Trecho legal A";"Por que A";"Trecho legal B";"Por que B";"Trecho legal C";"Por que C";"Trecho legal D";"Por que D";"Trecho legal E";"Por que E";media;autoral estilo VUNESP\n';

export default function Config() {
  const [tema, setTema] = useState<Tema>(lerTema());
  const [msg, setMsg] = useState<{ txt: string; erro?: boolean }>();
  const [colado, setColado] = useState('');
  const questoesImportadas = useStore((s) => s.questoesImportadas);
  const ocultarExemplos = useStore((s) => s.ocultarExemplos);
  const definirOcultar = useStore((s) => s.definirOcultarExemplos);
  const importarQuestoes = useStore((s) => s.importarQuestoes);
  const importarFlashcards = useStore((s) => s.importarFlashcards);
  const restaurar = useStore((s) => s.restaurarBackup);
  const gerarPlano = useStore((s) => s.gerarPlano);
  const apagarTudo = useStore((s) => s.apagarTudo);
  const refBackup = useRef<HTMLInputElement>(null);
  const refTextoBackup = useRef<HTMLTextAreaElement>(null);
  const [textoBackup, setTextoBackup] = useState('');
  const [textoRestaurar, setTextoRestaurar] = useState('');
  const [nuvem, setNuvem] = useState<StatusNuvem>(statusNuvem());
  useEffect(() => { const off = ouvirStatus(setNuvem); return () => { off(); }; }, []);
  const refQuestoes = useRef<HTMLInputElement>(null);
  const refCartoes = useRef<HTMLInputElement>(null);

  const trocarTema = (t: Tema) => { setTema(t); aplicarTema(t); };

  const exportar = async () => {
    const dados = extrairDados(useStore.getState());
    const json = JSON.stringify({ app: 'oj-tjsp', exportadoEm: new Date().toISOString(), dados });
    const ok = await salvarArquivo(`backup-oj-tjsp-${hoje()}.json`, json);
    if (ok) { setTextoBackup(''); setMsg({ txt: 'Backup salvo. Guarde o arquivo (Drive, e-mail, WhatsApp para você mesmo).' }); }
    else { setTextoBackup(json); setMsg({ txt: 'Este aparelho não deixou salvar o arquivo. Copie o texto do backup abaixo e guarde (por exemplo, numa nota ou mensagem para você mesmo).' }); }
  };
  const copiarBackup = async () => {
    try { await navigator.clipboard.writeText(textoBackup); setMsg({ txt: 'Backup copiado.' }); }
    catch { refTextoBackup.current?.select(); setMsg({ txt: 'Selecione o texto e copie manualmente.' }); }
  };
  const restaurarTexto = async () => {
    try {
      const j = JSON.parse(textoRestaurar);
      const dados: Partial<Dados> = j?.dados ?? j;
      if (!Array.isArray(dados.plano)) throw new Error('o texto não parece um backup desta plataforma');
      if (!await confirmar('Restaurar este backup? Os dados atuais serão substituídos.', true)) return;
      restaurar(dados);
      setTextoRestaurar('');
      setMsg({ txt: `Backup restaurado (${dados.plano.length} dias de cronograma).` });
    } catch (e) {
      setMsg({ txt: `Não foi possível restaurar: ${(e as Error).message}`, erro: true });
    }
  };

  const importarBackup = async (f?: File) => {
    if (!f) return;
    try {
      const j = JSON.parse(await lerArquivo(f));
      const dados: Partial<Dados> = j?.dados ?? j;
      if (!Array.isArray(dados.plano)) throw new Error('arquivo não parece um backup desta plataforma');
      if (!await confirmar('Restaurar este backup? Os dados atuais serão substituídos.', true)) return;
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

      <Cartao titulo="Backup do progresso">
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
          {nuvem === 'local'
            ? 'Seus dados estão salvos só neste aparelho. Faça backup toda semana e antes de trocar de celular ou limpar o navegador.'
            : `Seus dados ficam salvos na sua conta Claude, de forma privada, e abrem em qualquer aparelho. Situação: ${{ conectando: 'conectando…', sincronizado: 'sincronizado ✓', salvando: 'salvando…', erro: 'erro ao salvar na conta (há uma cópia neste aparelho)', local: '' }[nuvem]}. O backup em arquivo é uma garantia extra.`}
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Botao onClick={exportar}>⬇ Exportar backup (JSON)</Botao>
          <Botao variante="secundario" onClick={() => refBackup.current?.click()}>⬆ Restaurar backup</Botao>
        </div>
        {textoBackup && (
          <div className="mt-3">
            <textarea ref={refTextoBackup} readOnly className={cx(campo, 'font-mono text-xs')} rows={4} value={textoBackup} onFocus={(e) => e.target.select()} />
            <Botao variante="secundario" className="mt-2 w-full" onClick={copiarBackup}>Copiar texto do backup</Botao>
          </div>
        )}
        <textarea className={cx(campo, 'mt-3 font-mono text-xs')} rows={2} placeholder="…ou cole aqui o texto de um backup para restaurar" value={textoRestaurar} onChange={(e) => setTextoRestaurar(e.target.value)} />
        <Botao variante="secundario" className="mt-2 w-full" disabled={!textoRestaurar.trim()} onClick={restaurarTexto}>Restaurar do texto colado</Botao>
        <input ref={refBackup} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { importarBackup(e.target.files?.[0]); e.target.value = ''; }} />
      </Cartao>

      <Cartao titulo="Importar questões">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Arquivo JSON (lista de questões no formato do README) ou CSV com ";". Questões com o mesmo <code>id</code> são substituídas.
          Banco atual: {questoesImportadas.length} importada(s) + {ocultarExemplos ? 0 : QUESTOES_EXEMPLO.length} de exemplo.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Botao onClick={() => refQuestoes.current?.click()}>Escolher arquivo</Botao>
          <Botao variante="secundario" onClick={() => void salvarArquivo('modelo-questoes.json', JSON.stringify([QUESTOES_EXEMPLO[0]], null, 2))}>Modelo JSON</Botao>
          <Botao variante="secundario" onClick={() => void salvarArquivo('modelo-questoes.csv', '﻿' + MODELO_CSV_QUESTOES, 'text/csv')}>Modelo CSV</Botao>
          <Botao variante="secundario" onClick={() => void salvarArquivo('materias-e-topicos.json', JSON.stringify(edital.topicos.map((t) => ({ materia: t.materia, topico: t.id, nome: t.nome })), null, 2))}>Lista de matérias/tópicos</Botao>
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
        <Botao variante="secundario" className="mt-3 w-full" onClick={async () => { if (await confirmar('Gerar o cronograma de novo? Marcações, links de vídeo e anotações dos dias serão perdidos.')) { gerarPlano(); setMsg({ txt: 'Cronograma gerado de novo.' }); } }}>
          Gerar cronograma novamente
        </Botao>
      </Cartao>

      <Cartao titulo="Zona de perigo">
        <Botao variante="perigo" className="w-full" onClick={async () => { if (await confirmar('Apagar TODOS os dados deste aparelho? Faça um backup antes.', true) && await confirmar('Tem certeza? Não dá para desfazer.', true)) { apagarTudo(); setMsg({ txt: 'Dados apagados.' }); } }}>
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
