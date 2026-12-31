import { expect, test } from '@playwright/test';

const siteUrl = 'https://gdsribeiro.com.br/';
const englishUrl = `${siteUrl}en/`;
const title = 'Gabriel Ribeiro | Portfolio';
const description = 'Portfolio of Gabriel Ribeiro, Computer Science graduate (UFF). '
  + 'Experience and projects with React, Vue.js, Node.js, Python and AI.';

// O HTML que o build publica, antes de o JavaScript mexer nele. O esqueleto é
// tudo que não muda com o idioma: elementos, classes, endereços, fotos, tags e
// os números de cada trecho (datas, contagens). Os <span lang> que só marcam um
// trecho em português ficam de fora.
const skeleton = (page, path) => page.evaluate(async (address) => {
  const html = await (await fetch(address)).text();
  const { head, body } = new DOMParser().parseFromString(html, 'text/html');
  const kept = ['id', 'class', 'href', 'src', 'data-photo', 'data-stack', 'data-testid',
    'aria-controls', 'aria-labelledby', 'aria-hidden', 'type', 'width', 'height', 'loading'];
  // O canonical é o único endereço que muda de uma página para a outra.
  const headItems = [...head.children].map((element) => [element.tagName,
    ...['name', 'property', 'rel', 'type', 'hreflang'].map((name) => element.getAttribute(name)),
    element.getAttribute('rel') === 'canonical' ? null : element.getAttribute('href')].join(' '));

  const bodyItems = [];
  const walk = (element, depth) => {
    for (const child of element.children) {
      const marker = child.tagName === 'SPAN' && child.attributes.length === 1 && child.hasAttribute('lang')
        && [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim());
      if (!marker) {
        const attributes = kept.filter((name) => child.hasAttribute(name))
          .map((name) => `${name}=${child.getAttribute(name)}`);
        const own = [...child.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent);
        const numbers = child.textContent.match(/\d+/g)?.join(',');
        bodyItems.push([depth, child.tagName, ...attributes, own.join('').trim() ? 'texto' : '',
          child.querySelector(':not(span[lang])') ? '' : numbers ?? ''].join(' '));
      }
      walk(child, depth + 1);
    }
  };
  walk(body, 0);
  return { head: headItems, body: bodyItems };
}, path);

test('as duas páginas têm a mesma estrutura', async ({ page }) => {
  await page.goto('/');

  const portuguese = await skeleton(page, '/');
  const english = await skeleton(page, '/en/');

  expect(english.body.length).toBeGreaterThan(300);
  expect(english.body).toEqual(portuguese.body);
  expect(english.head).toEqual(portuguese.head);
});

for (const [path, lang, canonical] of [['/', 'pt-BR', siteUrl], ['/en/', 'en', englishUrl]]) {
  test(`a página ${path} declara o idioma, o próprio endereço e as duas versões`, async ({ page }) => {
    await page.goto(path);

    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    const alternates = await page.locator('head link[rel="alternate"]').evaluateAll((links) => links
      .map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]));
    expect(alternates).toEqual([['pt-BR', siteUrl], ['en', englishUrl], ['x-default', siteUrl]]);
  });
}

test.describe('sem JavaScript, como leem os robôs de prévia', () => {
  test.use({ javaScriptEnabled: false });

  test('o head em inglês tem a descrição, o Open Graph, o Twitter Card e o cargo', async ({ page }) => {
    await page.goto('/en/');

    await expect(page).toHaveTitle(title);
    const tags = {
      'name="description"': description,
      'property="og:locale"': 'en_US',
      'property="og:url"': englishUrl,
      'property="og:title"': title,
      'property="og:description"': description,
      'property="og:image"': `${siteUrl}og-image.png`,
      'property="og:image:alt"': 'Gabriel Ribeiro, Fullstack Developer',
      'name="twitter:title"': title,
      'name="twitter:description"': description,
    };
    for (const [attribute, content] of Object.entries(tags)) {
      await expect(page.locator(`head meta[${attribute}]`), attribute).toHaveAttribute('content', content);
    }
    const data = JSON.parse(await page.locator('head script[type="application/ld+json"]').textContent());
    expect(data.jobTitle).toBe('Fullstack Developer');
    await expect(page.locator('.identity p')).toHaveText(data.jobTitle);
  });
});

test('não sobra texto em português fora dos trechos marcados', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('.marquee-track ul').first()).toBeAttached();

  const texts = await page.evaluate(() => {
    const marked = (element) => element.closest('[lang="pt-BR"], script, style');
    const found = [document.title];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (!marked(walker.currentNode.parentElement)) found.push(walker.currentNode.textContent);
    }
    for (const element of document.querySelectorAll('[alt], [aria-label], [title]')) {
      if (marked(element)) continue;
      found.push(...['alt', 'aria-label', 'title'].map((name) => element.getAttribute(name) ?? ''));
    }
    for (const meta of document.querySelectorAll('meta[content]')) found.push(meta.content);
    return found;
  });

  // Nomes próprios que aparecem no meio de frases em inglês.
  const names = /Rio das Ostras|OstraTech|https?:\S+/g;
  const portuguese = /[áàâãéêíóôõúç]|(?<![\p{L}.])(de|da|das|dos|em|um|uma|para|com|que|não|ao|os|na|mais|sobre|foto|ver|atualizado)(?![\p{L}.])/iu;
  expect(texts.filter((text) => portuguese.test(text.replace(names, '')))).toEqual([]);
});

test('os nomes de cursos e de vídeos e o título do TCC ficam em português, marcados', async ({ page }) => {
  await page.goto('/en/');

  for (const name of await page.locator('#cursos .course-list li > span:first-child').all()) {
    if (await name.textContent() !== 'MySQL') await expect(name).toHaveAttribute('lang', 'pt-BR');
  }
  for (const name of await page.locator('.video > span:last-child').all()) {
    await expect(name).toHaveAttribute('lang', 'pt-BR');
  }
  const thesis = page.locator('.entry-thesis');
  await expect(thesis.locator('[lang="pt-BR"]'))
    .toHaveText('Preservando privacidade em navegadores agênticos: uma extensão para mascaramento de dados sensíveis');
  await expect(thesis).toContainText('(Preserving privacy in agentic browsers: a browser extension for masking sensitive data)');
});

test.describe('textos que vêm do JavaScript, em inglês', () => {
  const stubClipboard = (page, fails) => page.addInitScript((reject) => {
    Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: undefined });
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      configurable: true,
      get: () => ({ writeText: () => (reject ? Promise.reject(new Error('falhou')) : Promise.resolve()) }),
    });
  }, fails);

  test('o aviso de link copiado', async ({ page }) => {
    await stubClipboard(page, false);
    await page.goto('/en/');

    await page.getByRole('button', { name: 'Share', exact: true }).click();

    await expect(page.getByRole('status')).toHaveText('Link copied');
  });

  test('o aviso de falha na cópia', async ({ page }) => {
    await stubClipboard(page, true);
    await page.goto('/en/');

    await page.getByRole('button', { name: 'Share', exact: true }).click();

    await expect(page.getByRole('status')).toHaveText(`Couldn't copy the link. The address is ${englishUrl}`);
  });

  test('o botão que abre e recolhe os projetos', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/en/');
    const toggle = page.locator('[aria-controls="repos"]');

    await expect(toggle).toHaveText('Show more');
    await toggle.click();
    await expect(toggle).toHaveText('Show less');
    await toggle.click();
    await expect(toggle).toHaveText('Show more');
  });

  test('o rótulo do carrossel', async ({ page }) => {
    await page.goto('/en/');
    await page.locator('.marquee').scrollIntoViewIfNeeded();

    await expect(page.locator('.marquee-track ul').first()).toHaveAttribute('aria-label', 'Technologies');
  });
});

test('o carrossel e as tags aparecem na página em inglês também sem o CDN', async ({ page }) => {
  await page.route('https://esm.sh/**', (route) => route.abort());
  await page.goto('/en/');

  await expect(page.locator('.skill-placeholder')).not.toHaveCount(0);
  await expect(page.locator('[data-stack] li.tag').first()).toBeVisible();
});

// Textos em inglês têm outro tamanho.
for (const width of [320, 390, 1440]) {
  test(`em ${width}px, a página em inglês não passa da largura da tela`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/en/');
    await page.evaluate(() => document.fonts.ready);

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('o link direto para uma seção usa a mesma âncora do português', async ({ page }) => {
  await page.goto('/en/#projetos');

  await expect(page.getByRole('heading', { level: 2, name: 'Projects' })).toBeInViewport();
});
