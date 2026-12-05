/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// base './' permite publicar em subpastas (ex.: GitHub Pages) sem configurar nada.
export default defineConfig({
  base: './',
  // O texto das leis (textos-lei) é um arquivo à parte, carregado só ao abrir a Lei seca.
  build: { chunkSizeWarningLimit: 800 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Oficial de Justiça TJSP – Estudos',
        short_name: 'OJ TJSP',
        description: 'Plataforma pessoal de estudos para o concurso de Oficial de Justiça do TJSP (VUNESP).',
        lang: 'pt-BR',
        theme_color: '#1e3a8a',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,json}'] }
    })
  ],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] }
});
