import { expect, test } from '@playwright/test';

const card = (page) => page.getByRole('article', { name: 'Keep My Secrets Secret (KM2S)' });
const shots = [
  ['Sem o KM2S', 'Página de teste sem o KM2S: CPF, telefone, e-mail, CNPJ, RG, IP e cartão à vista'],
  ['Com o KM2S', 'A mesma página com o KM2S: os dados cobertos por tarjas, e só o CPF sob o mouse aparece'],
];

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('o KM2S mostra a página antes e depois da extensão, com legenda', async ({ page }) => {
  await expect(card(page).getByRole('figure')).toHaveText(shots.map(([caption]) => caption));
  await expect(card(page).getByRole('button', { name: /^Ampliar foto/ })).toHaveCount(2);

  const link = await card(page).getByRole('link', { name: 'Abrir o site do KM2S' }).boundingBox();
  for (const [index, [, description]] of shots.entries()) {
    const image = card(page).getByRole('figure').nth(index).getByRole('img');
    await expect(image).toHaveAttribute('alt', description);
    await expect(image).toHaveAttribute('loading', 'lazy');
    expect((await image.boundingBox()).y).toBeGreaterThan(link.y + link.height);
  }
});

for (const [caption, description] of shots) {
  test(`a captura "${caption}" abre ampliada`, async ({ page }) => {
    await card(page).getByRole('button', { name: `Ampliar foto: ${description}` }).click();

    const image = page.getByRole('dialog', { name: 'Foto ampliada' }).getByRole('img', { name: description });
    await expect(image).toBeVisible();
    expect(await image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(1000);
  });
}

test('em 320px, com a fonte em 200%, as capturas cabem no card', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });

  await expect(card(page).getByRole('figure')).toHaveCount(2);
  const box = await card(page).boundingBox();
  for (const figure of await card(page).getByRole('figure').all()) {
    const { x, width } = await figure.boundingBox();
    expect(x).toBeGreaterThanOrEqual(box.x);
    expect(x + width).toBeLessThanOrEqual(box.x + box.width);
  }
});
