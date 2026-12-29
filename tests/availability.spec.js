import { expect, test } from '@playwright/test';

const status = 'Em busca de uma nova oportunidade';
const conditions = 'Remoto ou presencial, com possibilidade de realocação';

const home = (page) => page.getByRole('region', { name: 'Início' });
const badge = (page) => page.getByRole('banner').locator('.availability');
const contact = (page) => home(page).getByRole('link', { name: 'Entre em contato', exact: true });

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

// Foto, nome, cargo e ícones: o que divide o header com o selo.
const headerParts = async (page) => {
  const parts = await page.locator('.identity-photo, .identity h1, .identity p, .site-header .contacts a').all();
  return Promise.all(parts.map((part) => part.boundingBox()));
};

const open = async (page, width, height = 900) => {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
};

test('o selo é um bloco só no header, com a disponibilidade e as condições', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('.availability')).toHaveCount(1);
  await expect(badge(page).getByText(status, { exact: true })).toBeVisible();
  await expect(badge(page).getByText(conditions, { exact: true })).toBeVisible();
});

for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [901, 900], [1024, 768], [1440, 900]]) {
  test(`em ${width}x${height} o selo fica na primeira tela, centralizado e sem sobrepor o header`, async ({ page }) => {
    await open(page, width, height);

    await expect(badge(page)).toBeInViewport({ ratio: 1 });
    const box = await badge(page).boundingBox();
    const pageWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(Math.abs(box.x + box.width / 2 - pageWidth / 2)).toBeLessThan(2);
    for (const part of await headerParts(page)) expect(overlaps(box, part)).toBe(false);
  });
}

for (const width of [1024, 1440, 1920]) {
  test(`em ${width}px o selo fica entre o nome e os ícones sem aumentar o header`, async ({ page }) => {
    await open(page, width);
    const box = await badge(page).boundingBox();
    const name = await page.getByRole('heading', { level: 1 }).boundingBox();
    const icon = await page.getByRole('banner').getByRole('link').first().boundingBox();

    expect(box.y).toBeGreaterThanOrEqual(6); // não encosta no topo
    expect(box.x).toBeGreaterThan(name.x + name.width);
    expect(box.x + box.width).toBeLessThan(icon.x);
    const header = () => page.getByRole('banner').boundingBox();
    const height = (await header()).height;
    await badge(page).evaluate((element) => element.remove());
    expect(height).toBe((await header()).height);
  });
}

for (const width of [320, 390, 768, 901, 1023]) {
  test(`em ${width}px o selo tem uma linha própria abaixo do nome e dos ícones`, async ({ page }) => {
    await open(page, width);
    const box = await badge(page).boundingBox();

    for (const part of await headerParts(page)) expect(box.y).toBeGreaterThanOrEqual(part.y + part.height);
  });
}

// Fonte ampliada pelo navegador, e não por CSS: as media queries acompanham.
for (const width of [320, 390, 768, 901, 1024, 1440]) {
  test(`em ${width}px, com a fonte do navegador em 200%, o selo não sobrepõe nada`, async ({ page }) => {
    const session = await page.context().newCDPSession(page);
    await session.send('Page.enable');
    await session.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
    await open(page, width);
    const box = await badge(page).boundingBox();

    for (const part of await headerParts(page)) expect(overlaps(box, part)).toBe(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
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

test('o botão acompanha a margem esquerda do resumo', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const left = async (locator) => (await locator.boundingBox()).x;
  const summary = await left(page.locator('.summary'));
  expect(await left(contact(page))).toBeCloseTo(summary, 0);
});
