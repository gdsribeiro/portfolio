import { expect, test } from '@playwright/test';
import { contrast } from './helpers.js';

const widths = [320, 390, 768, 1024, 1440];

test('a página usa o fundo escuro com texto branco', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(11, 18, 20)');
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
