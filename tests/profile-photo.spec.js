import { expect, test } from '@playwright/test';

const photoOf = (page) => page.getByRole('banner').getByRole('img', { name: 'Foto de Gabriel Ribeiro' });

// Desktop, até 900px e telas estreitas (até 399px).
for (const [width, size] of [[1440, 144], [901, 144], [900, 72], [400, 72], [399, 56], [320, 56]]) {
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

  await expect(photo).toHaveAttribute('width', '144');
  await expect(photo).toHaveAttribute('height', '144');
  await expect(photo).toHaveJSProperty('complete', true);
  expect(await photo.evaluate((element) => element.naturalWidth)).toBeGreaterThanOrEqual(144 * 3);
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

// Nas telas largas a foto desce pelo menu inteiro e avança sobre o Início, sem cobrir botões nem texto.
for (const width of [901, 1024, 1440, 1920]) {
  test(`em ${width}px a foto atravessa o menu sem cobrir os botões`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const photo = await photoOf(page).boundingBox();
    const nav = await page.locator('.site-nav').boundingBox();

    expect(photo.y + photo.height).toBeGreaterThanOrEqual(nav.y + nav.height + 16);
    for (const link of await page.getByRole('navigation').getByRole('link').all()) {
      expect((await link.boundingBox()).x).toBeGreaterThanOrEqual(photo.x + photo.width);
    }
    const summary = await page.locator('.summary').boundingBox();
    expect(summary.y).toBeGreaterThan(photo.y + photo.height);

    // O menu é uma camada própria: a foto tem que ficar na frente dele.
    const onTop = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y).className,
      { x: photo.x + photo.width / 2, y: nav.y + nav.height / 2 });
    expect(onTop).toBe('identity-photo');
  });
}

// Com a fonte ampliada o menu vira o ☰, na linha da foto: ela não pode cobrir o botão.
test('com a fonte do navegador em 200%, a foto fica dentro do header, sem cobrir o ☰', async ({ page }) => {
  const session = await page.context().newCDPSession(page);
  await session.send('Page.enable');
  await session.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const photo = await photoOf(page).boundingBox();
  const button = await page.getByRole('button', { name: 'Abrir menu' }).boundingBox();

  expect(photo.y + photo.height).toBeLessThanOrEqual((await page.getByRole('banner').boundingBox()).height);
  expect(photo.x + photo.width).toBeLessThanOrEqual(button.x);
});

for (const width of [390, 900]) {
  test(`em ${width}px a foto fica dentro do header`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const photo = await photoOf(page).boundingBox();

    expect(photo.y + photo.height).toBeLessThanOrEqual((await page.getByRole('banner').boundingBox()).height);
  });
}

// A sombra destaca a foto onde ela passa por cima do menu e do Início.
test('nas telas largas a foto tem sombra', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await expect(photoOf(page)).not.toHaveCSS('box-shadow', 'none');
});

const lightAngle = (photo) => photo.evaluate((element) => getComputedStyle(element).getPropertyValue('--light-angle'));

test('uma luz gira na borda da foto, sem girar a foto', async ({ page }) => {
  await page.goto('/');
  const photo = photoOf(page);

  await expect(photo).toHaveCSS('background-image', /conic-gradient/);
  const start = await lightAngle(photo);
  await expect.poll(() => lightAngle(photo)).not.toBe(start);
  await expect(photo).toHaveCSS('transform', 'none');
  await expect(photo).toHaveCSS('rotate', 'none');
});

test('quem desativa movimentos vê a borda da foto parada', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  await expect(photoOf(page)).toHaveCSS('background-image', /conic-gradient/);
  await expect(photoOf(page)).toHaveCSS('animation-name', 'none');
});
