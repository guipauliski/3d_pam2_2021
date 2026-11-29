// Gera uma versão de arquivo único (HTML com CSS e JS embutidos) para publicar como Artifact no claude.ai.
// Uso: npm run build:artifact  →  dist-artifact/oj-tjsp.html
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = 'dist-artifact';
execSync(`npx vite build --mode artifact --outDir ${out} --emptyOutDir`, { stdio: 'inherit' });

const html = readFileSync(join(out, 'index.html'), 'utf8');
const js = html.match(/<script type="module" crossorigin src="\.\/([^"]+)"/)[1];
const css = html.match(/<link rel="stylesheet" crossorigin href="\.\/([^"]+)"/)[1];
const codigo = readFileSync(join(out, js), 'utf8').replace(/<\/script/gi, '<\\/script');
const estilo = readFileSync(join(out, css), 'utf8');

const tema = `try{var t=localStorage.getItem('oj-tema')||'sistema';var h=document.documentElement.getAttribute('data-theme');var s=h?h==='dark':matchMedia('(prefers-color-scheme: dark)').matches;if(t==='escuro'||(t==='sistema'&&s))document.documentElement.classList.add('dark');}catch(e){}`;

const pagina = `<title>Oficial de Justiça TJSP</title>
<style>${estilo}</style>
<script>${tema}</script>
<div id="root"></div>
<script type="module">${codigo}</script>
`;
writeFileSync(join(out, 'oj-tjsp.html'), pagina);
console.log(`OK: ${out}/oj-tjsp.html (${Math.round(pagina.length / 1024)} KB)`);
