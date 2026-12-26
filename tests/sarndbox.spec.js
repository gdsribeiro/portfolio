import { expect, test } from '@playwright/test';

test('apresenta a SARndbox com fotos', async ({ page }) => {
  await page.goto('/#projetos');

  const project = page.getByRole('article', { name: 'SARndbox: caixa de areia interativa' });

  await expect(project).toContainText('IFRJ, campus Arraial do Cabo');
  await expect(project).toContainText('voluntário no projeto de Iniciação Científica');
  await expect(project).toContainText('Construção da “SandBox” e aplicação ao ensino de Geografia');
  await expect(project.getByTestId('period')).toHaveText('2018');
  await expect(project.getByRole('img')).toHaveCount(3);
  for (const image of await project.getByRole('img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty('complete', true);
    expect(await image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
  }
});
