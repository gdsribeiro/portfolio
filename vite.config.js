import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vite';
import { imagetools } from 'vite-imagetools';
import { skills } from './src/data/skills.js';
import { describeTag, parseStack } from './src/data/tags.js';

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

// Preenche as listas de stack com o mesmo conteúdo que o React monta depois:
// é o que aparece enquanto ele não chega, sem JavaScript ou com o CDN fora do ar.
function stackTagsFallback() {
  const tag = (label, eager) => {
    const { className, icon } = describeTag(label);
    const iconClass = icon?.className ? `class="${icon.className}" ` : '';
    const image = icon
      ? `<img ${iconClass}src="${icon.src}" alt="" width="16" height="16"${eager ? '' : ' loading="lazy"'}>`
      : '';
    return `<li class="${className}">${image}${label}</li>`;
  };

  return {
    name: 'stack-tags-fallback',
    transformIndexHtml(html) {
      let listIndex = 0;
      return html.replace(/(<ul\b[^>]*\bdata-stack="([^"]*)"[^>]*>)(<\/ul>)/g, (match, open, stack, close) => {
        const first = listIndex++ === 0;
        const tags = parseStack(stack).map((label, index) => tag(label, first && index === 0)).join('');
        return open + tags + close;
      });
    },
  };
}

// Na Vercel, o 404.html responde com status 404 a todo endereço que não existe.
// O preview do Vite não faz isso sozinho; sem este plugin, a resposta vem vazia.
function notFoundPage() {
  return {
    name: 'not-found-page',
    configurePreviewServer(server) {
      const { root, build } = server.config;
      const outDir = resolve(root, build.outDir);
      // Roda depois da entrega dos arquivos: o que chega aqui e não é uma página
      // do build não existe.
      return () => server.middlewares.use((req, res, next) => {
        const { pathname } = new URL(req.url, 'http://localhost');
        if (pathname.endsWith('.html') && existsSync(join(outDir, pathname))) return next();
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(readFileSync(join(outDir, '404.html')));
      });
    },
  };
}

// Nitidez nas fotos com ?sharpen: o vite-imagetools não traz essa transformação.
const sharpen = (config) => ('sharpen' in config ? (_state, image) => image.sharpen() : undefined);

// ?crop=LARGURAxALTURA corta a partir do canto superior esquerdo: o plugin não corta
// dois lados de uma vez. Vem antes das outras, para o w= reduzir a foto já cortada.
function crop({ crop: size }) {
  if (!size) return undefined;
  const [width, height] = size.split('x').map(Number);
  return (state, image) => {
    state.info.width = width;
    state.info.height = height;
    return image.extract({ left: 0, top: 0, width, height });
  };
}

export default defineConfig({
  root: 'src',
  // Várias páginas: um endereço desconhecido não cai na home.
  appType: 'mpa',
  plugins: [
    imagetools({ extendTransforms: (builtins) => [crop, ...builtins, sharpen] }),
    skillsFallback(),
    stackTagsFallback(),
    notFoundPage(),
  ],
  // JSX sem instalar o React: cada arquivo importa createElement do CDN.
  oxc: {
    jsx: { runtime: 'classic', pragma: 'createElement' },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rolldownOptions: {
      input: ['src/index.html', 'src/en/index.html', 'src/404.html'].map((page) => resolve(import.meta.dirname, page)),
    },
  },
});
