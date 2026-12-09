import { Link } from 'react-router-dom';
import { Titulo } from '../components/ui';
import { hoje } from '../lib/datas';
import { vencidos } from '../lib/sm2';
import { useStore } from '../store/store';

export default function Mais() {
  const cartoes = useStore((s) => vencidos(s.flashcards, hoje()).length);
  const andamento = useStore((s) => Boolean(s.simuladoAtual));
  const itens = [
    { to: '/trilha', t: 'Trilha de domínio', d: 'Quanto você domina cada tópico e o próximo passo', e: '🧭' },
    { to: '/tutor', t: 'Tutor IA', d: 'Tire dúvidas, gere questões e exporte para o DeepTutor', e: '🤖' },
    { to: '/simulados', t: 'Simulados', d: andamento ? 'Você tem um simulado em andamento' : 'Prova completa (70 q., 5 h) e minissimulados', e: '📝' },
    { to: '/discursiva', t: 'Discursiva', d: 'Temas, editor cronometrado e autoavaliação', e: '✍️' },
    { to: '/revisao', t: 'Revisão', d: `${cartoes} flashcard(s) para hoje · caderno de erros · anotações`, e: '🔁' },
    { to: '/atualidades', t: 'Atualidades', d: 'Registre notícias e revise por flashcard', e: '📰' },
    { to: '/config', t: 'Configurações', d: 'Tema, backup, tutor IA, importar questões e flashcards', e: '⚙️' }
  ];
  return (
    <div>
      <Titulo>Mais</Titulo>
      <ul className="space-y-2">
        {itens.map((i) => (
          <li key={i.to}>
            <Link to={i.to} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <span className="text-2xl" aria-hidden>{i.e}</span>
              <span>
                <span className="block font-semibold">{i.t}</span>
                <span className="block text-sm text-slate-600 dark:text-slate-400">{i.d}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
