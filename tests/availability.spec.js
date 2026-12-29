import { expect, test } from '@playwright/test';

const status = 'Em busca de uma nova oportunidade';
const conditions = 'Presencial ou remoto, com disponibilidade de realocação';

const home = (page) => page.getByRole('region', { name: 'Início' });
const badge = (page) => home(page).locator('.availability');
const contact = (page) => home(page).getByRole('link', { name: 'Entre em contato', exact: true });

test('o selo diz em um bloco só a disponibilidade e as condições, acima do resumo', async ({ page }) => {
  await page.goto('/');

  await expect(badge(page)).toHaveCount(1);
  await expect(badge(page).getByText(status, { exact: true })).toBeVisible();
  await expect(badge(page).getByText(conditions, { exact: true })).toBeVisible();

  const box = await badge(page).boundingBox();
  const summary = await page.locator('.summary').boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(summary.y);
});

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`o selo aparece inteiro na primeira tela em ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    await expect(badge(page)).toBeInViewport({ ratio: 1 });
  });
}

test('o botão abaixo do resumo abre o mesmo e-mail dos ícones de contato', async ({ page }) => {
  await page.goto('/');
  const email = await page.getByRole('banner').getByRole('link', { name: 'E-mail', exact: true }).getAttribute('href');

  await expect(contact(page)).toHaveAttribute('href', email);

  const summary = await page.locator('.summary').boundingBox();
  expect((await contact(page).boundingBox()).y).toBeGreaterThanOrEqual(summary.y + summary.height);
});

for (const width of [320, 1440]) {
  test(`em ${width}px o botão tem área de toque de pelo menos 44px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    const box = await contact(page).boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  });
}

test('o botão mostra o foco pelo teclado', async ({ page }) => {
  await page.goto('/');
  await contact(page).focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');

  await expect(contact(page)).toBeFocused();
  await expect(contact(page)).toHaveCSS('outline-style', 'solid');
  await expect(contact(page)).toHaveCSS('outline-color', 'rgb(45, 255, 158)');
});

test('o contêiner do botão quebra a linha quando receber outros', async ({ page }) => {
  await page.goto('/');

  await expect(home(page).locator('.home-actions')).toHaveCSS('flex-wrap', 'wrap');
});

test('o selo e o botão acompanham a margem esquerda do resumo', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const left = async (locator) => (await locator.boundingBox()).x;
  const summary = await left(page.locator('.summary'));
  expect(await left(badge(page))).toBeCloseTo(summary, 0);
  expect(await left(contact(page))).toBeCloseTo(summary, 0);
});
