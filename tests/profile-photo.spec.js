import { expect, test } from '@playwright/test';

const photoOf = (page) => page.getByRole('banner').getByRole('img', { name: 'Foto de Gabriel Ribeiro' });

// Desktop, até 900px e telas estreitas (até 399px).
for (const [width, size] of [[1440, 96], [901, 96], [900, 72], [400, 72], [399, 56], [320, 56]]) {
  test(`em ${width}px a foto de perfil tem ${size}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const box = await photoOf(page).boundingBox();

    expect(box.width).toBe(size);
    expect(box.height).toBe(size);
  });
}

// O espaço reservado antes do CSS é o do desktop, e o arquivo tem que cobrir telas de alta densidade.
test('a foto reserva o tamanho do desktop e é nítida em telas de alta densidade', async ({ page }) => {
  await page.goto('/');
  const photo = photoOf(page);

  await expect(photo).toHaveAttribute('width', '96');
  await expect(photo).toHaveAttribute('height', '96');
  await expect(photo).toHaveJSProperty('complete', true);
  expect(await photo.evaluate((element) => element.naturalWidth)).toBeGreaterThanOrEqual(96 * 3);
});

test('em 320px o nome e o cargo continuam ao lado da foto', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const photo = await photoOf(page).boundingBox();

  for (const text of [page.getByRole('heading', { level: 1 }), page.getByRole('banner').getByText('Desenvolvedor Fullstack')]) {
    const box = await text.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(photo.x + photo.width);
  }
});
