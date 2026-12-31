import { expect, test } from '@playwright/test';

const address = 'gdsribeiro.dev@gmail.com';

// Na ordem em que aparecem.
const contacts = [
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/gdsribeiro', icon: 'i.bi-linkedin' },
  { name: 'GitHub', href: 'https://github.com/gdsribeiro', icon: 'i.bi-github' },
  { name: 'Claude', href: 'https://claude.ai/u/gdsribeiro', icon: 'i.bi-claude' },
  { name: 'Instagram', href: 'https://www.instagram.com/gdsribeiro.dev/', icon: 'i.bi-instagram' },
  { name: 'Telegram', href: 'https://t.me/gdsribeiro', icon: 'i.bi-telegram' },
];
const names = contacts.map(({ name }) => name);
const areas = [['header', 'banner'], ['footer', 'contentinfo']];

const icons = (page, role) => page.getByRole(role).locator('.contacts').getByRole('link');
const email = (page, role) => page.getByRole(role).getByRole('link', { name: address, exact: true });
const labels = (locator) => locator.evaluateAll((all) => all.map((link) => link.getAttribute('aria-label')));
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
// Quantas linhas o texto ocupa.
const lines = (locator) => locator.evaluate((element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
});

test('o footer fica no fim da tela mesmo com pouco conteúdo', async ({ page }) => {
  // Tela mais alta que o conteúdo, para a página não ter rolagem.
  await page.setViewportSize({ width: 1280, height: 10000 });
  await page.goto('/');

  const box = await page.getByRole('contentinfo').boundingBox();

  expect(box.y + box.height).toBeCloseTo(page.viewportSize().height, 0);
});

for (const path of ['/']) {
  for (const [area, role] of areas) {
    test(`em ${path}, o ${area} tem os cinco ícones em ordem, com nome e endereço`, async ({ page }) => {
      await page.goto(path);

      await expect(icons(page, role)).toHaveCount(contacts.length);
      expect(await labels(icons(page, role))).toEqual(names);
      for (const { name, href } of contacts) {
        const link = page.getByRole(role).getByRole('link', { name, exact: true });
        await expect(link).toHaveAttribute('href', href);
        await expect(link).toHaveAttribute('title', name);
      }
    });

    test(`em ${path}, o ${area} mostra o e-mail por extenso, como link`, async ({ page }) => {
      await page.goto(path);

      await expect(email(page, role)).toHaveText(address);
      await expect(email(page, role)).toHaveAttribute('href', `mailto:${address}`);
      await expect(page.getByRole(role).locator('.bi-envelope')).toHaveCount(0);
    });
  }
}

test('o e-mail fica abaixo do cargo no header e abaixo do nome no footer', async ({ page }) => {
  await page.goto('/');

  for (const [role, above] of [['banner', '.identity p'], ['contentinfo', '.site-footer strong']]) {
    const link = await email(page, role).boundingBox();
    const text = await page.locator(above).boundingBox();
    // A área de toque avança um pouco sobre o texto de cima; o desenho, não.
    expect(link.y + link.height / 2).toBeGreaterThan(text.y + text.height);
    expect(link.x).toBeCloseTo(text.x, 0);
  }
});

test('o e-mail tem foco visível pelo teclado', async ({ page }) => {
  await page.goto('/');

  await page.keyboard.press('Tab');

  await expect(email(page, 'banner')).toBeFocused();
  await expect(email(page, 'banner')).toHaveCSS('outline-color', 'rgb(45, 255, 158)');
  await expect(email(page, 'banner')).not.toHaveCSS('outline-style', 'none');
});

test('os ícones vêm do Bootstrap Icons, sem SVG escrito na página', async ({ page }) => {
  await page.goto('/');

  for (const [, role] of areas) {
    for (const { name, icon } of contacts) {
      const element = page.getByRole(role).getByRole('link', { name, exact: true }).locator(icon);
      await expect(element).toHaveAttribute('aria-hidden', 'true');
      // A largura vem da fonte dos ícones, que pode ainda estar chegando.
      await expect.poll(async () => (await element.boundingBox()).width).toBeGreaterThan(10);
    }
  }
  await expect(page.locator('svg')).toHaveCount(0);
  await expect.poll(() => page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].some((font) => font.family.includes('bootstrap-icons') && font.status === 'loaded');
  })).toBe(true);
});

for (const width of [320, 360, 390, 575, 576, 768, 1440]) {
  for (const path of ['/']) {
    test(`em ${path} a ${width}px, o header mostra os cinco ícones ${width < 576 ? 'abaixo do e-mail' : 'ao lado do nome'}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);

      expect(await labels(icons(page, 'banner'))).toEqual(names);
      const identity = await page.locator('.identity').boundingBox();
      for (const link of await icons(page, 'banner').all()) {
        const box = await link.boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        if (width >= 576) expect(box.x).toBeGreaterThanOrEqual(identity.x + identity.width);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
      const tops = await icons(page, 'banner').evaluateAll((all) => all.map((link) => link.getBoundingClientRect().top));
      expect(new Set(tops).size).toBe(1);
      for (const text of [page.locator('.identity h1'), page.locator('.identity p'), email(page, 'banner')]) {
        expect(await lines(text)).toBe(1);
      }
      if (width < 576) {
        // Abaixo do e-mail, sem invadir a área de toque dele, e alinhados à esquerda, com a foto.
        const address = await email(page, 'banner').boundingBox();
        const first = icons(page, 'banner').first();
        expect((await first.boundingBox()).y).toBeGreaterThanOrEqual(address.y + address.height - 0.5);
        const photoLeft = (await page.locator('.identity-photo').boundingBox()).x;
        expect(Math.abs((await first.locator('i').boundingBox()).x - photoLeft)).toBeLessThanOrEqual(1);
      }
      const photo = await page.locator('.identity-photo').boundingBox();
      const text = await page.locator('.identity > div').boundingBox();
      expect(text.x).toBeGreaterThanOrEqual(photo.x + photo.width);
      expect((await email(page, 'banner').boundingBox()).height).toBeGreaterThanOrEqual(44);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
    });
  }

  test(`em ${width}px, o footer mostra os cinco ícones e o e-mail sem rolagem lateral`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');

    expect(await labels(icons(page, 'contentinfo'))).toEqual(names);
    for (const link of await page.getByRole('contentinfo').getByRole('link').all()) {
      const box = await link.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}

// Fonte ampliada pelo navegador, e não por CSS: as media queries acompanham.
for (const path of ['/']) {
  test(`em ${path} a 320px com a fonte em 200%, o e-mail aparece inteiro`, async ({ page }) => {
    const session = await page.context().newCDPSession(page);
    await session.send('Page.enable');
    await session.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    for (const [, role] of areas) {
      const link = email(page, role);
      const box = await link.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
      // Cortado seria um texto mais largo que o próprio link.
      expect(await link.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
    }
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}

for (const width of [320]) {
  test(`em ${width}px, os ícones do footer começam alinhados ao nome`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');

    const footer = page.getByRole('contentinfo');
    const address = await email(page, 'contentinfo').boundingBox();
    const icon = await footer.getByRole('link', { name: 'LinkedIn' }).locator('i').boundingBox();

    expect(icon.y).toBeGreaterThan(address.y + address.height - 1);
    expect(Math.abs(icon.x - address.x)).toBeLessThanOrEqual(1);
  });
}

// Em 280px o e-mail quebra em duas linhas: o texto não pode encostar no de cima.
test('em 280px, o e-mail quebrado em duas linhas não invade o cargo', async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 844 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  const link = email(page, 'banner');
  expect(await lines(link)).toBe(2);
  const top = await link.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect().top;
  });
  const role = await page.locator('.identity p').boundingBox();
  expect(top).toBeGreaterThanOrEqual(role.y + role.height - 0.5);
});
