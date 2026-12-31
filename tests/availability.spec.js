import { expect, test } from '@playwright/test';

const status = 'Em busca de um novo desafio!';
const conditions = 'Remoto ou presencial, com possibilidade de realocação';

const home = (page) => page.getByRole('region', { name: 'Início' });
const badge = (page) => home(page).locator('.availability');
const contact = (page) => home(page).getByRole('link', { name: 'Entre em contato', exact: true });

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const open = async (page, width, height = 900) => {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
};

test('o selo é um bloco só no Início, com a disponibilidade e as condições', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('.availability')).toHaveCount(1);
  await expect(badge(page).getByText(status, { exact: true })).toBeVisible();
  await expect(badge(page).getByText(conditions, { exact: true })).toBeVisible();
});

for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [901, 900], [1024, 768], [1440, 900]]) {
  test(`em ${width}x${height} o selo fica na primeira tela, acima do resumo e alinhado a ele`, async ({ page }) => {
    await open(page, width, height);

    await expect(badge(page)).toBeInViewport({ ratio: 1 });
    const box = await badge(page).boundingBox();
    const summary = await page.locator('.summary').boundingBox();
    const photo = await page.locator('.identity-photo').boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(summary.y);
    expect(box.x).toBeCloseTo(summary.x, 0);
    expect(overlaps(box, photo)).toBe(false);
  });
}

test('o selo tem a largura do texto, não a da coluna', async ({ page }) => {
  await open(page, 1440);

  const summary = await page.locator('.summary').boundingBox();
  expect((await badge(page).boundingBox()).width).toBeLessThan(summary.width * 0.75);
});

// Fonte ampliada pelo navegador, e não por CSS: as media queries acompanham.
for (const width of [320, 390, 768, 901, 1024, 1440]) {
  test(`em ${width}px, com a fonte do navegador em 200%, o selo não alarga a página`, async ({ page }) => {
    const session = await page.context().newCDPSession(page);
    await session.send('Page.enable');
    await session.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
    await open(page, width);

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('o botão abaixo do resumo abre o mesmo e-mail do header', async ({ page }) => {
  await page.goto('/');
  const email = await page.getByRole('banner').getByRole('link', { name: 'gdsribeiro.dev@gmail.com', exact: true }).getAttribute('href');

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

test('o botão acompanha a margem esquerda do resumo', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const left = async (locator) => (await locator.boundingBox()).x;
  const summary = await left(page.locator('.summary'));
  expect(await left(contact(page))).toBeCloseTo(summary, 0);
});
