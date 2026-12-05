import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import Atualidades from './pages/Atualidades';
import Checklist from './pages/Checklist';
import Obrigatorio from './pages/Obrigatorio';
import Config from './pages/Config';
import Cronograma from './pages/Cronograma';
import DiaDetalhe from './pages/DiaDetalhe';
import Discursiva from './pages/Discursiva';
import LeiDetalhe from './pages/LeiDetalhe';
import LeiSeca from './pages/LeiSeca';
import Mais from './pages/Mais';
import Painel from './pages/Painel';
import Questoes from './pages/Questoes';
import Revisao from './pages/Revisao';
import SimuladoExecucao from './pages/SimuladoExecucao';
import SimuladoResultado from './pages/SimuladoResultado';
import Simulados from './pages/Simulados';
import { useStore } from './store/store';

export default function App() {
  const [pronto, setPronto] = useState(useStore.persist.hasHydrated());

  useEffect(() => {
    const fim = () => {
      // Primeira abertura: gera o cronograma automaticamente.
      if (useStore.getState().plano.length === 0) useStore.getState().gerarPlano();
      setPronto(true);
    };
    if (useStore.persist.hasHydrated()) fim();
    return useStore.persist.onFinishHydration(fim);
  }, []);

  if (!pronto) return <div className="p-8 text-center text-slate-500">Carregando seus dados…</div>;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Painel />} />
        <Route path="/cronograma" element={<Cronograma />} />
        <Route path="/cronograma/:data" element={<DiaDetalhe />} />
        <Route path="/lei-seca" element={<LeiSeca />} />
        <Route path="/lei-seca/:lei" element={<LeiDetalhe />} />
        <Route path="/questoes" element={<Questoes />} />
        <Route path="/simulados" element={<Simulados />} />
        <Route path="/simulados/executar" element={<SimuladoExecucao />} />
        <Route path="/simulados/resultado/:id" element={<SimuladoResultado />} />
        <Route path="/discursiva" element={<Discursiva />} />
        <Route path="/revisao" element={<Revisao />} />
        <Route path="/atualidades" element={<Atualidades />} />
        <Route path="/checklist" element={<Checklist />} />
        <Route path="/obrigatorio" element={<Obrigatorio />} />
        <Route path="/config" element={<Config />} />
        <Route path="/mais" element={<Mais />} />
        <Route path="*" element={<Painel />} />
      </Routes>
    </Layout>
  );
}
