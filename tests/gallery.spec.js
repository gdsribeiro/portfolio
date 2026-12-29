import { expect, test } from '@playwright/test';

const photos = [
  'Mapa topográfico projetado sobre a caixa de areia',
  'Equipe ao lado do pôster sobre a construção da caixa de areia',
  'Três participantes no IFRJ de Portas Abertas 2018',
  'Duas pessoas junto à caixa de areia com o mapa projetado',
];
const photo = (page, description) => page.getByRole('button', { name: `Ampliar foto: ${description}` });
const dialog = (page) => page.getByRole('dialog', { name: 'Foto ampliada' });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('a foto abre ampliada, sem legenda, e o foco vai para Fechar', async ({ page }) => {
  await photo(page, photos[0]).click();

  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByRole('img', { name: photos[0] })).toBeVisible();
  await expect(dialog(page).locator('figcaption, p')).toHaveCount(0);
  await expect(dialog(page).getByRole('button', { name: 'Fechar' })).toBeFocused();
});

test('a foto ampliada tem só o X como botão, e as setas não trocam a foto', async ({ page }) => {
  await photo(page, photos[0]).click();

  await expect(dialog(page).getByRole('button')).toHaveCount(1);
  await expect(dialog(page).getByRole('button')).toHaveText('');
  await page.keyboard.press('ArrowRight');
  await expect(dialog(page).getByRole('img')).toHaveAttribute('alt', photos[0]);
});

test('o teclado abre a foto, e o Esc fecha e devolve o foco', async ({ page }) => {
  await photo(page, photos[1]).focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page).getByRole('img', { name: photos[1] })).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(dialog(page)).toBeHidden();
  await expect(photo(page, photos[1])).toBeFocused();
});

test('o X fecha e devolve o foco para a foto', async ({ page }) => {
  await photo(page, photos[2]).click();
  await dialog(page).getByRole('button', { name: 'Fechar' }).click();

  await expect(dialog(page)).toBeHidden();
  await expect(photo(page, photos[2])).toBeFocused();
});

test('clicar fora da foto ampliada fecha e devolve o foco para a foto', async ({ page }) => {
  await photo(page, photos[0]).click();
  // O <dialog> ocupa a tela toda: o canto é a área escura em volta da foto.
  await dialog(page).click({ position: { x: 8, y: 8 } });

  await expect(dialog(page)).toBeHidden();
  await expect(photo(page, photos[0])).toBeFocused();
});

test('clicar na própria foto ampliada não fecha', async ({ page }) => {
  await photo(page, photos[0]).click();
  await dialog(page).getByRole('img').click();

  await expect(dialog(page)).toBeVisible();
});

// Foto em pé, a mais difícil de caber.
for (const [width, height] of [[320, 568], [667, 375], [1440, 900]]) {
  test(`a foto ampliada e o X cabem na tela em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await photo(page, photos[3]).click();

    for (const element of [dialog(page).getByRole('img'), dialog(page).getByRole('button', { name: 'Fechar' })]) {
      await expect(element).toBeInViewport({ ratio: 1 });
    }
  });
}

for (const width of [320, 1440]) {
  test(`as fotos dos cards aparecem inteiras, sem corte, em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const images = page.locator('.photo img');

    await expect(images).toHaveCount(13);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveJSProperty('complete', true);
      const { shown, original } = await image.evaluate((element) => ({
        shown: element.clientWidth / element.clientHeight,
        original: element.naturalWidth / element.naturalHeight,
      }));
      expect(Math.abs(shown / original - 1), await image.getAttribute('alt')).toBeLessThan(0.03);
    }
  });
}
