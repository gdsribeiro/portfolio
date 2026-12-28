import { expect, test } from '@playwright/test';

const contests = (page) => page.getByRole('article', { name: 'Competições de programação' });

test('o card das competições conta as participações na Olimpíada e na Maratona', async ({ page }) => {
  await page.goto('/#destaques');

  await expect(contests(page).getByTestId('period')).toHaveText('2016 a 2023');
  await expect(contests(page).locator('p:not(.card-date)')).toHaveText([
    'No ensino médio, participei de três edições da Olimpíada Brasileira de Informática, de 2016 a 2018.',
    'Na graduação, participei de quatro edições da Maratona de Programação, de 2020 a 2023.',
  ]);
});

test('o card das competições não usa siglas nem mostra classificações', async ({ page }) => {
  await page.goto('/#destaques');

  await expect(contests(page)).toBeVisible();
  await expect(contests(page)).not.toContainText(/\b(OBI|ICPC|UFF)\b/);
  await expect(contests(page)).not.toContainText(/\dº|lugar|menç|primeira fase/i);
});

test('o card das competições tem a foto individual como principal e três miniaturas', async ({ page }) => {
  await page.goto('/#destaques');
  const photos = contests(page).getByRole('button', { name: /^Ampliar foto/ });

  await expect(photos).toHaveCount(4);
  await expect(contests(page).locator('.photo-main')).toHaveAccessibleName('Ampliar foto: Gabriel Ribeiro com a camiseta da Maratona de Programação');
  await expect(photos.nth(1)).toHaveAccessibleName('Ampliar foto: Grupo com balões na Maratona de Programação');
  await expect(photos.nth(2)).toHaveAccessibleName('Ampliar foto: Participantes da Maratona de Programação em volta de uma mesa');
  await expect(photos.nth(3)).toHaveAccessibleName('Ampliar foto: Treinamento para a Olimpíada Brasileira de Informática em um laboratório, em 2016');
  for (const image of await contests(page).getByRole('img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
    await expect(image).toHaveAttribute('loading', 'lazy');
  }
});

for (const width of [1024, 1440]) {
  test(`em ${width}px o card das competições ocupa a linha, com a foto ao lado do texto`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const card = await contests(page).boundingBox();
    const photo = await contests(page).locator('.photo-main').boundingBox();
    const title = await contests(page).getByRole('heading').boundingBox();
    const list = await page.locator('.highlights').boundingBox();

    expect(card.width).toBeCloseTo(list.width, 0);
    expect(title.x).toBeGreaterThanOrEqual(photo.x + photo.width);
    expect(title.y).toBeLessThan(photo.y + photo.height);
    expect(photo.height).toBeLessThan(450); // foto em pé: não pode tomar a tela
  });
}

test('no celular a foto das competições fica acima do texto, na largura do card', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const card = await contests(page).boundingBox();
  const photo = await contests(page).locator('.photo-main').boundingBox();
  const title = await contests(page).getByRole('heading').boundingBox();

  expect(photo.width).toBeCloseTo(card.width, 0);
  expect(title.y).toBeGreaterThanOrEqual(photo.y + photo.height);
});
