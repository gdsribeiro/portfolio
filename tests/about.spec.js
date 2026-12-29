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
  await expect(home).toContainText('estágio em startup de tecnologia');
  await expect(home).toContainText('do protótipo à produção');
  await expect(home.getByRole('heading', { name: 'Sobre' })).toHaveCount(0);
});

test('o resumo são dois parágrafos alinhados à esquerda em um bloco centralizado', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const paragraphs = page.getByRole('region', { name: 'Início' }).locator('p');

  await expect(paragraphs).toHaveCount(2);
  for (const paragraph of await paragraphs.all()) {
    await expect(paragraph).toHaveCSS('text-align', /^(left|start)$/);
    await expect(paragraph).toHaveCSS('hyphens', 'auto');
    await expect(paragraph).toHaveCSS('text-indent', '0px');

    const box = await paragraph.boundingBox();
    const pageWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(box.width).toBeLessThanOrEqual(800);
    expect(Math.abs(box.x + box.width / 2 - pageWidth / 2)).toBeLessThan(2);
  }
});

for (const width of [390, 1440]) {
  test(`em ${width}px o resumo tem fonte de 1.5rem`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    for (const paragraph of await page.locator('.summary p').all()) {
      await expect(paragraph).toHaveCSS('font-size', '24px');
    }
  });
}

test('em 320px, com a fonte em 200%, o resumo não rola para o lado', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
