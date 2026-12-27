import { defineConfig } from 'vite';
import { skills } from './src/data/skills.js';

// Preenche a faixa de Habilidades antes de o React montar, a partir da mesma
// lista: espaços do tamanho dos ícones, para a página não pular, e os nomes em
// texto para quem está sem JavaScript.
function skillsFallback() {
  const items = '<li class="d-flex align-items-center"><span class="skill-placeholder"></span></li>'.repeat(skills.length);
  const list = (attributes) => `<ul class="list-unstyled d-flex mb-0" ${attributes}>${items}</ul>`;
  const names = skills.map(({ name }) => name).join(', ');
  const fallback = `<div class="marquee-track marquee-placeholder" aria-hidden="true">${list('')}${list('aria-hidden="true"')}</div>`
    + `<noscript><p class="wrap mb-0 text-center">${names}</p></noscript>`;

  return {
    name: 'skills-fallback',
    transformIndexHtml: (html) => html.replace('<!-- skills -->', fallback),
  };
}

export default defineConfig({
  root: 'src',
  plugins: [skillsFallback()],
  // JSX sem instalar o React: cada arquivo importa createElement do CDN.
  oxc: {
    jsx: { runtime: 'classic', pragma: 'createElement' },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
});
