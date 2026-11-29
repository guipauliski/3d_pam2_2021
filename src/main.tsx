import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter, MemoryRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Modo "artifact": versão para abrir no claude.ai (sem service worker; rotas em memória).
const ARTIFACT = import.meta.env.MODE === 'artifact';
const Roteador = ARTIFACT ? MemoryRouter : HashRouter;

// Service worker: deixa o app instalável e funcionando offline. Atualiza sozinho quando houver versão nova.
if (!ARTIFACT) registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Roteador>
      <App />
    </Roteador>
  </React.StrictMode>
);
