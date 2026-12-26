import { expect, test } from '@playwright/test';

test('apresenta o projeto de renda de bilros com fotos', async ({ page }) => {
  await page.goto('/#destaques');

  const project = page.getByRole('article', { name: 'Bilros e Algoritmos' });

  await expect(project).toContainText('renda de bilros');
  await expect(project).toContainText('Semana Acadêmica do IFRJ em 2022');
  await expect(project.getByRole('img')).toHaveCount(4);
  for (const image of await project.getByRole('img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty('complete', true);
    expect(await image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(project.getByRole('link', { name: 'Bilro-IFRJ no GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/Diogo2550/Bilro-IFRJ',
  );
  await expect(page.getByRole('heading', { name: 'Repositórios' })).toHaveCount(0);
});
