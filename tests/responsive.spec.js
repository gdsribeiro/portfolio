import { expect, test } from '@playwright/test';

const doubleFont = (page) => page.addStyleTag({ content: ':root { font-size: 200%; }' });
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// Cada palavra do nome e do cargo tem que caber inteira em uma linha.
const brokenWords = (page) => page.locator('.identity h1, .identity p').evaluateAll((elements) => elements
  .flatMap((element) => [...element.textContent.matchAll(/\S+/g)].filter(({ 0: word, index }) => {
    const range = document.createRange();
    range.setStart(element.firstChild, index);
    range.setEnd(element.firstChild, index + word.length);
    return range.getClientRects().length > 1;
  }).map(([word]) => word)));

// As demais larguras já são cobertas em theme.spec.js.
for (const [width, height] of [[360, 740], [375, 667], [576, 900], [1920, 1080], [667, 375], [844, 390]]) {
  test(`não há rolagem lateral em ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');

    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}

for (const [width, height] of [[667, 375], [768, 1024], [1440, 900]]) {
  test(`os seis botões do menu cabem em uma linha em ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const links = page.getByRole('navigation').getByRole('link');

    await expect(links).toHaveCount(6);
    const rows = new Set();
    for (const link of await links.all()) {
      await expect(link).toBeInViewport({ ratio: 1 });
      const box = await link.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      rows.add(box.y);
    }
    expect(rows.size).toBe(1);
  });
}

// No celular os botões não cabem: o menu desliza e traz o da seção atual.
for (const width of [320, 390]) {
  test(`em ${width}px o menu desliza até o botão da seção atual`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const link = (name) => page.getByRole('navigation').getByRole('link', { name });
    await expect(link('Início')).toBeInViewport({ ratio: 1 });
    await expect(link('Certificações')).not.toBeInViewport({ ratio: 1 });

    for (const [id, name] of [['certificacoes', 'Certificações'], ['destaques', 'Destaques'], ['inicio', 'Início']]) {
      await page.evaluate((target) => document.getElementById(target).scrollIntoView({ behavior: 'instant' }), id);
      await expect(link(name)).toHaveAttribute('aria-current', 'location');
      await expect(link(name)).toBeInViewport({ ratio: 1 });
    }
    expect((await link('Início').boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}

for (const width of [320, 360]) {
  test(`os ícones de contato ficam ao lado do nome em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const identity = await page.locator('.identity').boundingBox();
    const icons = page.getByRole('banner').locator('.contacts').getByRole('link');

    await expect(icons).toHaveCount(2);
    for (const icon of await icons.all()) {
      await expect(icon).toBeInViewport({ ratio: 1 });
      const box = await icon.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(identity.x + identity.width);
      expect(box.y).toBeGreaterThanOrEqual(identity.y);
      expect(box.y + box.height).toBeLessThanOrEqual(identity.y + identity.height);
    }
    expect(await brokenWords(page)).toEqual([]);
  });
}

test('com a fonte dobrada, o nome e o cargo não se partem no meio da palavra', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await doubleFont(page);
  await page.evaluate(() => document.fonts.ready);

  expect(await brokenWords(page)).toEqual([]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('com a fonte dobrada, as miniaturas dos vídeos cabem nos cards', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver mais 3 vídeos' }).click();
  await doubleFont(page);

  const cut = await page.locator('.video-thumb').evaluateAll((thumbs) => thumbs
    .map((thumb) => thumb.getBoundingClientRect().right - thumb.closest('.card-body').getBoundingClientRect().right)
    .filter((excess) => excess > 0));
  expect(cut).toEqual([]);
});

test('com a fonte dobrada, as fotos pequenas não se sobrepõem', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await doubleFont(page);

  const rows = await page.locator('.thumbs').evaluateAll((lists) => lists.map((list) => {
    const card = list.parentElement.getBoundingClientRect();
    const boxes = [...list.querySelectorAll('img')].map((image) => image.getBoundingClientRect());
    return boxes.filter((box, index) => box.right > card.right || boxes.slice(index + 1).some((other) => box.left < other.right
      && other.left < box.right && box.top < other.bottom && other.top < box.bottom)).length;
  }));
  expect(rows).toEqual([0, 0, 0, 0]);
});

test('com a fonte dobrada, as tags e as disciplinas cabem nos cards', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  // O React troca os elementos das tags: espera ele terminar.
  await page.waitForLoadState('networkidle');
  // Com os cards recolhidos, as tags deles não seriam medidas.
  await page.locator('#projetos .toggle').click();
  await doubleFont(page);
  await page.evaluate(() => document.fonts.ready);

  const cut = await page.locator('.card .tag, .card .course').evaluateAll((tags) => tags
    .filter((tag) => {
      const body = tag.closest('.card-body') ?? tag.closest('.card');
      const limit = body.getBoundingClientRect().right - parseFloat(getComputedStyle(body).paddingRight) / 2;
      return tag.getBoundingClientRect().right > limit;
    })
    .map((tag) => tag.textContent.trim()));
  expect(cut).toEqual([]);
});

// Enquanto a fonte do Google não chega, o texto usa a fonte reserva, que pode
// ser mais larga. A Verdana é uma das mais largas.
for (const family of ['system-ui', 'Verdana']) {
  test(`em 320px, com a fonte em 200% e a reserva ${family}, a página não rola para o lado`, async ({ page }) => {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    await page.evaluate((name) => {
      document.documentElement.style.fontSize = '200%';
      document.body.style.fontFamily = name;
    }, family);

    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}
