import { expect, test } from '@playwright/test';

const card = (page) => page.getByRole('article', { name: 'Keep My Secrets Secret (KM2S)' });
const description = 'A mesma página com o KM2S: os dados cobertos por tarjas, e só o CPF sob o mouse aparece';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('o KM2S mostra a página com a extensão, sem legenda', async ({ page }) => {
  await expect(card(page).getByRole('button', { name: /^Ampliar foto/ })).toHaveCount(1);
  await expect(card(page).getByRole('figure')).toHaveCount(0);

  const link = await card(page).getByRole('link', { name: 'Abrir o site do KM2S' }).boundingBox();
  const image = card(page).getByRole('img', { name: description });
  await expect(image).toHaveAttribute('loading', 'lazy');
  expect((await image.boundingBox()).y).toBeGreaterThan(link.y + link.height);
});

test('a captura abre ampliada', async ({ page }) => {
  await card(page).getByRole('button', { name: `Ampliar foto: ${description}` }).click();

  const image = page.getByRole('dialog', { name: 'Foto ampliada' }).getByRole('img', { name: description });
  await expect(image).toBeVisible();
  expect(await image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(1000);
});

test('em 320px, com a fonte em 200%, a captura cabe no card', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });

  const box = await card(page).boundingBox();
  const { x, width } = await card(page).getByRole('img', { name: description }).boundingBox();
  expect(x).toBeGreaterThanOrEqual(box.x);
  expect(x + width).toBeLessThanOrEqual(box.x + box.width);
});
