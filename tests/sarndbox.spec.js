import { expect, test } from '@playwright/test';

test('apresenta a construção da SARndbox com referência à UC Davis e fotos', async ({ page }) => {
  await page.goto('/#destaques');

  const project = page.getByRole('article', { name: 'Construção da SARndbox' });

  await expect(project).toContainText('voluntário no projeto de Iniciação Científica');
  await expect(project).toContainText('Construção da “SandBox” e aplicação ao ensino de Geografia');
  await expect(project).toContainText('Ajudei a configurar a caixa de areia de realidade aumentada');
  await expect(project).toContainText('sensor Kinect');
  await expect(project.getByRole('link', { name: 'SARndbox na UC Davis' })).toHaveAttribute(
    'href',
    'https://www.cs.ucdavis.edu/~okreylos/ResDev/SARndbox/MainPage.html',
  );
  await expect(project.getByTestId('period')).toHaveText('2018');
  await expect(project.getByRole('img')).toHaveCount(4);
  for (const image of await project.getByRole('img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty('complete', true);
    expect(await image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
  }
});

test('a foto principal é a da apresentação do pôster na JIT', async ({ page }) => {
  await page.goto('/#destaques');
  const photos = page.getByRole('article', { name: 'Construção da SARndbox' }).getByRole('img');

  await expect(photos.first()).toHaveAttribute('alt', 'Equipe ao lado do pôster sobre a construção da caixa de areia');
});
