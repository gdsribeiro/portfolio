import { expect, test } from '@playwright/test';

// Na ordem em que aparecem. Os três primeiros também ficam no header do celular.
const contacts = [
  { name: 'GitHub', href: 'https://github.com/gdsribeiro', icon: 'i.bi-github' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/gdsribeiro', icon: 'i.bi-linkedin' },
  { name: 'E-mail', href: 'mailto:gdsribeiro.dev@gmail.com', icon: 'i.bi-envelope' },
  { name: 'Instagram', href: 'https://www.instagram.com/gdsribeiro.dev/', icon: 'i.bi-instagram' },
  { name: 'HackerRank', href: 'https://www.hackerrank.com/profile/gdsribeiro', icon: 'img.icon-white' },
  { name: 'Claude', href: 'https://claude.ai/u/gdsribeiro', icon: 'i.bi-claude' },
];
const names = contacts.map(({ name }) => name);
const phoneNames = names.slice(0, 3);
const areas = [['header', 'banner'], ['footer', 'contentinfo']];

const links = (page, role) => page.getByRole(role).getByRole('link');
const labels = (locator) => locator.evaluateAll((all) => all.map((link) => link.getAttribute('aria-label')));
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('o footer fica no fim da tela mesmo com pouco conteúdo', async ({ page }) => {
  // Tela mais alta que o conteúdo, para a página não ter rolagem.
  await page.setViewportSize({ width: 1280, height: 10000 });
  await page.goto('/');

  const box = await page.getByRole('contentinfo').boundingBox();

  expect(box.y + box.height).toBeCloseTo(page.viewportSize().height, 0);
});

for (const path of ['/']) {
  for (const [area, role] of areas) {
    test(`em ${path}, o ${area} tem os seis contatos, com nome e endereço`, async ({ page }) => {
      await page.goto(path);

      await expect(links(page, role)).toHaveCount(contacts.length);
      expect(await labels(links(page, role))).toEqual(names);
      for (const { name, href } of contacts) {
        const link = page.getByRole(role).getByRole('link', { name, exact: true });
        await expect(link).toHaveAttribute('href', href);
        await expect(link).toHaveAttribute('title', name);
      }
    });
  }
}

test('os ícones vêm do Bootstrap Icons e do Simple Icons, sem SVG escrito na página', async ({ page }) => {
  await page.goto('/');

  for (const [, role] of areas) {
    for (const { name, icon } of contacts) {
      const element = page.getByRole(role).getByRole('link', { name, exact: true }).locator(icon);
      // A largura vem da fonte dos ícones ou do CDN, que podem ainda estar chegando.
      await expect.poll(async () => (await element.boundingBox()).width).toBeGreaterThan(10);
    }
    for (const element of await page.getByRole(role).locator('a i').all()) {
      await expect(element).toHaveAttribute('aria-hidden', 'true');
    }
  }
  await expect(page.locator('svg')).toHaveCount(0);
  await expect.poll(() => page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].some((font) => font.family.includes('bootstrap-icons') && font.status === 'loaded');
  })).toBe(true);
});

test('o ícone do HackerRank vem de uma versão fixa, decorativo e do tamanho dos outros', async ({ page }) => {
  await page.goto('/');

  for (const [, role] of areas) {
    const image = page.getByRole(role).getByRole('link', { name: 'HackerRank' }).locator('img');
    await expect(image).toHaveAttribute('src', /^https:\/\/cdn\.jsdelivr\.net\/npm\/simple-icons@\d+\.\d+\.\d+\/icons\/hackerrank\.svg$/);
    await expect(image).toHaveAttribute('alt', '');
    await expect(image).toHaveCSS('filter', 'brightness(0) invert(1)');
    await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true);
    const box = await image.boundingBox();
    expect([box.width, box.height]).toEqual([22, 22]);
  }
});

for (const [width, shown] of [[320, phoneNames], [390, phoneNames], [575, phoneNames], [576, names], [768, names], [1440, names]]) {
  for (const path of ['/']) {
    test(`em ${path} a ${width}px, o header mostra ${shown.length} contatos ao lado do nome`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);

      expect(await labels(links(page, 'banner'))).toEqual(shown);
      const identity = await page.locator('.identity').boundingBox();
      for (const link of await links(page, 'banner').all()) {
        const box = await link.boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.x).toBeGreaterThanOrEqual(identity.x + identity.width);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
      // Ícones numa linha só; nome e cargo também, ao lado da foto.
      const tops = await links(page, 'banner').evaluateAll((all) => all.map((link) => link.getBoundingClientRect().top));
      expect(new Set(tops).size).toBe(1);
      if (width >= 390) {
        for (const text of await page.locator('.identity h1, .identity p').all()) {
          expect(await text.evaluate((element) => element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight))).toBeCloseTo(1, 1);
        }
      }
      const photo = await page.locator('.identity-photo').boundingBox();
      const text = await page.locator('.identity > div').boundingBox();
      expect(text.x).toBeGreaterThanOrEqual(photo.x + photo.width);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
    });
  }

  test(`em ${width}px, o footer mostra os seis contatos sem rolagem lateral`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');

    expect(await labels(links(page, 'contentinfo'))).toEqual(names);
    for (const link of await links(page, 'contentinfo').all()) {
      const box = await link.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}

for (const width of [320, 390]) {
  test(`em ${width}px, os ícones do footer começam alinhados ao nome`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');

    const footer = page.getByRole('contentinfo');
    const name = await footer.locator('strong').boundingBox();
    const icon = await footer.getByRole('link', { name: 'GitHub' }).locator('i').boundingBox();

    expect(icon.y).toBeGreaterThan(name.y + name.height);
    expect(Math.abs(icon.x - name.x)).toBeLessThanOrEqual(1);
  });
}
