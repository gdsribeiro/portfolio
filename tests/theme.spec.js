import { expect, test } from '@playwright/test';
import { contrast } from './helpers.js';

const widths = [320, 390, 768, 1024, 1440];

test('a página usa o fundo escuro com texto branco', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(5, 8, 10)');
  await expect(page.locator('body')).toHaveCSS('color', 'rgb(255, 255, 255)');
});

for (const width of widths) {
  test(`as seções têm o mesmo alinhamento e não há rolagem lateral em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    const boxes = await page.locator('.wrap').evaluateAll((wraps) => wraps.map((wrap) => {
      const { left, width: size } = wrap.getBoundingClientRect();
      return `${left} ${size}`;
    }));
    expect(new Set(boxes).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('todos os textos têm contraste legível com o fundo', async ({ page }) => {
  await page.goto('/');

  const texts = await page.locator('body *').evaluateAll((elements) => elements
    .filter((element) => element.checkVisibility()
      && [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()))
    .map((element) => {
      let parent = element;
      while (getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)') parent = parent.parentElement;
      return [element.textContent.trim(), getComputedStyle(element).color, getComputedStyle(parent).backgroundColor];
    }));

  expect(texts.length).toBeGreaterThan(50);
  for (const [text, color, background] of texts) {
    expect(contrast(color, background), text).toBeGreaterThanOrEqual(4.5);
  }
});

test('o foco do teclado fica visível', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');

  const focused = page.locator(':focus-visible');
  await expect(focused).toHaveCSS('outline-style', 'solid');
  await expect(focused).toHaveCSS('outline-color', 'rgb(45, 255, 158)');
});

test('os textos acompanham o tamanho de fonte escolhido no navegador', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  // As duas medições precisam dos mesmos elementos: espera o React das tags.
  await page.waitForLoadState('networkidle');
  const sizes = () => page.locator('body *').evaluateAll((elements) => elements
    .filter((element) => element.checkVisibility()
      && [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()))
    .map((element) => [
      element.textContent.trim().slice(0, 40),
      parseFloat(getComputedStyle(element).fontSize),
      element.matches('h1, h2, .identity p'), // tamanho também acompanha a largura da tela
    ]));
  const before = await sizes();

  // Mesmo efeito de dobrar a fonte padrão nas preferências do navegador.
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });

  expect(before.length).toBeGreaterThan(50);
  const after = await sizes();
  for (const [index, [text, size, fluid]] of before.entries()) {
    if (fluid) expect(after[index][1], text).toBeGreaterThan(size);
    else expect(after[index][1], text).toBeCloseTo(size * 2, 0);
  }
});

for (const width of [320, 390]) {
  test(`com a fonte dobrada não há rolagem lateral em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.addStyleTag({ content: ':root { font-size: 200%; }' });

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('a navbar tem o mesmo fundo do header', async ({ page }) => {
  await page.goto('/');

  // O header não pinta fundo próprio: mostra o do body.
  await expect(page.locator('.site-header')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('.site-nav')).toHaveCSS('background-color', 'rgb(5, 8, 10)');
});

const backgrounds = [
  ['#inicio', 'rgb(20, 32, 39)'],
  ['#experiencia', 'rgb(11, 18, 20)'],
  ['#destaques', 'rgb(20, 32, 39)'],
  ['.skills', 'rgb(26, 79, 140)'],
  ['#projetos', 'rgb(20, 32, 39)'],
  ['#formacao', 'rgb(11, 18, 20)'],
  ['#certificacoes', 'rgb(20, 32, 39)'],
  ['#cursos', 'rgb(11, 18, 20)'],
  ['.site-footer', 'rgb(6, 26, 51)'],
];

test('as seções e o footer alternam os fundos escuros', async ({ page }) => {
  await page.goto('/');

  for (const [selector, color] of backgrounds) {
    await expect(page.locator(selector), selector).toHaveCSS('background-color', color);
  }
});

test('os cards de Projetos mantêm o fundo próprio', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('.repo-card').first()).toHaveCSS('background-color', 'rgb(11, 18, 20)');
});

test('os cards de Destaques intercalam três tons de azul', async ({ page }) => {
  await page.goto('/');

  const colors = await page.locator('#destaques .card').evaluateAll((cards) => cards
    .map((card) => getComputedStyle(card).backgroundColor));
  const [first, second, third] = ['rgb(6, 26, 51)', 'rgb(26, 79, 140)', 'rgb(17, 56, 96)'];
  expect(colors).toEqual([first, second, third, first, second, third]);
});

test('o texto selecionado usa o verde de detalhe com letra escura', async ({ page }) => {
  await page.goto('/');

  const selectors = ['body', 'h2', '.site-nav a', '.tag', '#destaques .card p', '#destaques .card a', '.repo-card p'];
  for (const selector of selectors) {
    // Procura e lê na mesma chamada: o React troca as tags, e um elemento já
    // fora da página devolve estilo vazio.
    const selection = await page.evaluate((selector) => {
      const { backgroundColor, color } = getComputedStyle(document.querySelector(selector), '::selection');
      return { backgroundColor, color };
    }, selector);
    expect(selection, selector).toEqual({ backgroundColor: 'rgb(45, 255, 158)', color: 'rgb(8, 16, 18)' });
  }
});
