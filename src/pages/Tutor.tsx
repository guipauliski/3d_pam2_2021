import { useMemo, useState } from 'react';
import { GerarQuestoesIA } from '../components/GerarQuestoesIA';
import { TutorIA } from '../components/TutorIA';
import { Botao, Cartao, Rotulo, Titulo, baixarArquivo, campo } from '../components/ui';
import { hoje } from '../lib/datas';
import { ROTULO_ACAO, proximosPassos } from '../lib/dominio';
import { edital, materiaPorId, topicoPorId, topicosDaMateria } from '../lib/edital';
import { gerarMaterial, materialUnico } from '../lib/exportarTutor';
import { useBanco, useStore } from '../store/store';
import { useTrilha } from './Trilha';

export default function Tutor() {
  const trilha = useTrilha();
  const banco = useBanco();
  const [materia, setMateria] = useState(edital.materias[0].id);
  const [topico, setTopico] = useState(topicosDaMateria(edital.materias[0].id)[0]?.id ?? '');

  // Contexto do tutor: onde o aluno está mais fraco.
  const contexto = useMemo(() => {
    const fracos = proximosPassos(trilha, 5)
      .map((d) => `- ${materiaPorId[d.topico.materia]?.nome} – ${d.topico.nome}: domínio ${d.pontuacao}/100 (próximo passo: ${ROTULO_ACAO[d.acao]})`);
    return fracos.length ? `Tópicos em que o aluno está mais fraco agora:\n${fracos.join('\n')}` : '';
  }, [trilha]);

  const exportar = (unico: boolean) => {
    const s = useStore.getState();
    const arquivos = gerarMaterial({ plano: s.plano, artigos: s.artigos, extras: s.extras, tentativas: s.tentativas, banco, notasTopico: s.notasTopico });
    if (unico) baixarArquivo(`material-oj-tjsp-${hoje()}.md`, materialUnico(arquivos), 'text/markdown');
    else arquivos.forEach((a, i) => setTimeout(() => baixarArquivo(a.nome, a.conteudo, 'text/markdown'), i * 300));
  };

  return (
    <div className="space-y-4">
      <Titulo voltar="/mais" sub="Tire dúvidas, gere questões e leve seu material para outros tutores.">Tutor IA</Titulo>

      <Cartao titulo="Conversar com o tutor">
        <TutorIA
          contexto={contexto}
          sugestoes={['O que devo estudar hoje?', 'Me explique citação por hora certa (CPC)', 'Quais as pegadinhas da VUNESP em prazos processuais?']}
        />
      </Cartao>

      <Cartao titulo="Gerar questões por tópico">
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <Rotulo texto="Matéria">
            <select className={campo} value={materia} onChange={(e) => { setMateria(e.target.value); setTopico(topicosDaMateria(e.target.value)[0]?.id ?? ''); }}>
              {edital.materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select>
          </Rotulo>
          <Rotulo texto="Tópico">
            <select className={campo} value={topico} onChange={(e) => setTopico(e.target.value)}>
              {topicosDaMateria(materia).map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
            </select>
          </Rotulo>
        </div>
        {topicoPorId[topico] && <GerarQuestoesIA key={topico} topico={topico} />}
      </Cartao>

      <Cartao titulo="Usar com o DeepTutor (ou outro tutor)">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Baixe seu material em Markdown: edital por matéria, os textos de lei que você colou, suas anotações, o caderno de erros e um perfil com seus pontos fracos.
          No DeepTutor, crie uma base de conhecimento e envie estes arquivos. O passo a passo está em <code>docs/DEEPTUTOR.md</code> no repositório.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Botao onClick={() => exportar(true)}>⬇ Material em um arquivo (.md)</Botao>
          <Botao variante="secundario" onClick={() => exportar(false)}>⬇ Um arquivo por matéria</Botao>
        </div>
      </Cartao>
    </div>
  );
}
