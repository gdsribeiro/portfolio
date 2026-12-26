import { expect, test } from '@playwright/test';

test('o Início apresenta nome, foto, cargo e resumo', async ({ page }) => {
  await page.goto('/');

  const home = page.getByRole('region', { name: 'Início' });
  const photo = page.getByRole('banner').getByRole('img', { name: 'Foto de Gabriel Ribeiro' });

  await expect(page.getByRole('heading', { level: 1, name: 'Gabriel Ribeiro' })).toBeVisible();
  await expect(photo).toBeVisible();
  await expect(photo).toHaveJSProperty('complete', true);
  expect(await photo.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole('banner').getByText('Desenvolvedor Fullstack', { exact: true })).toBeVisible();
  await expect(home).toContainText('3 anos de experiência');
  await expect(home).toContainText('do protótipo à produção');
  await expect(home.getByRole('heading', { name: 'Sobre' })).toHaveCount(0);
});

test('o resumo são dois parágrafos justificados em um bloco centralizado', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const paragraphs = page.getByRole('region', { name: 'Início' }).locator('p');

  await expect(paragraphs).toHaveCount(2);
  for (const paragraph of await paragraphs.all()) {
    await expect(paragraph).toHaveCSS('text-align', 'justify');
    await expect(paragraph).toHaveCSS('hyphens', 'auto');
    expect(await paragraph.evaluate((element) => parseFloat(getComputedStyle(element).textIndent))).toBeGreaterThan(0);

    const box = await paragraph.boundingBox();
    const pageWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(box.width).toBeLessThanOrEqual(800);
    expect(Math.abs(box.x + box.width / 2 - pageWidth / 2)).toBeLessThan(2);
  }
});
