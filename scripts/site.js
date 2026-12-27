// Usado para gravar as cópias (record-cdn.js) e para conferir os endereços com a
// rede real (check-urls.js): sobe o site e faz o navegador baixar tudo dele.
import { build, preview } from 'vite';
import { technologies } from '../src/data/skills.js';
import { iconUrl } from '../src/data/tags.js';

// Todos os ícones da lista, mesmo que algum não apareça na página.
export const icons = technologies.filter(({ icon }) => icon).map(({ icon }) => iconUrl(icon));

export async function serveSite() {
  await build({ logLevel: 'warn' });
  const server = await preview({ preview: { port: 4190 }, logLevel: 'warn' });
  return { url: server.resolvedUrls.local[0], close: () => server.close() };
}

// Abre a página e carrega o que só viria com rolagem, cliques ou outros
// caracteres. Devolve o que não carregou, com o status ou o erro.
export async function visitSite(page, url, { images = icons } = {}) {
  const broken = new Set();
  page.on('response', (response) => {
    if (response.status() >= 400) broken.add(`${response.status()} ${response.url()}`);
  });
  page.on('requestfailed', (request) => broken.add(`${request.failure().errorText} ${request.url()}`));

  await page.goto(url, { waitUntil: 'networkidle' });
  // O carrossel só é montado quando a faixa chega perto da tela.
  await page.locator('.marquee').scrollIntoViewIfNeeded();
  await page.locator('.marquee img').first().waitFor().catch(() => broken.add('carrossel não montado'));

  await page.evaluate(async (extra) => {
    const loaded = (image) => new Promise((resolve) => {
      if (image.complete) return resolve();
      image.onload = resolve;
      image.onerror = resolve;
    });
    const added = extra.map((src) => Object.assign(new Image(), { src }));
    // Imagens adiadas, inclusive as dos vídeos ainda escondidos.
    for (const image of document.images) image.loading = 'eager';
    await Promise.all([...document.images, ...added].map(loaded));
    // Todos os recortes de cada fonte, e não só os dos caracteres na tela.
    await Promise.allSettled([...document.fonts].map((font) => font.load()));
  }, images);
  await page.waitForLoadState('networkidle');

  // Uma folha com o integrity errado é baixada, mas não é aplicada.
  const ignored = await page.locator('link[rel="stylesheet"]')
    .evaluateAll((links) => links.filter((link) => !link.sheet).map((link) => link.href));
  for (const href of ignored) broken.add(`folha de estilo não aplicada ${href}`);

  return [...broken];
}
