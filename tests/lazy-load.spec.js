import { expect, test } from '@playwright/test';

const viewports = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
const carouselIcons = (page) => page.locator('.marquee img');

// Guarda os pedidos ao CDN do React desde a abertura da página.
function watchReact(page) {
  const requests = [];
  page.on('request', (request) => {
    if (request.url().startsWith('https://esm.sh/')) requests.push(request.url());
  });
  return requests;
}

// Quanto falta rolar até o topo da faixa aparecer no fim da tela.
const distanceToCarousel = (page) => page.locator('.marquee')
  .evaluate((element) => element.getBoundingClientRect().top - window.innerHeight);

for (const viewport of viewports) {
  test.describe(`em ${viewport.width}px`, () => {
    test.use({ viewport });

    test('não baixa o React ao abrir a página', async ({ page }) => {
      const requests = watchReact(page);
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      expect(requests).toEqual([]);
      await expect(carouselIcons(page)).toHaveCount(0);
    });

    test('monta o carrossel antes de a faixa aparecer na tela', async ({ page }) => {
      await page.goto('/');
      const distance = await distanceToCarousel(page);
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), distance - 600);

      await expect(carouselIcons(page)).toHaveCount(44);
      expect(await distanceToCarousel(page)).toBeGreaterThan(0);
    });
  });
}

test('só os ícones de tags fora da primeira tela são adiados', async ({ page }) => {
  await page.goto('/');
  const icons = page.locator('.tag img');

  await expect(icons).toHaveCount(19);
  // O primeiro aparece ao abrir a página em 1440px.
  await expect(icons.first()).not.toHaveAttribute('loading', 'lazy');
  for (const icon of (await icons.all()).slice(1)) {
    await expect(icon).toHaveAttribute('loading', 'lazy');
  }
});

test('a foto de perfil não é adiada', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('.identity-photo')).not.toHaveAttribute('loading', 'lazy');
});
