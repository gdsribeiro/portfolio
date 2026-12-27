import { expect, test } from '@playwright/test';

const viewports = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
const carouselIcons = (page) => page.locator('.marquee img');

// Quanto falta rolar até o topo da faixa aparecer no fim da tela.
const distanceToCarousel = (page) => page.locator('.marquee')
  .evaluate((element) => element.getBoundingClientRect().top - window.innerHeight);

for (const viewport of viewports) {
  test.describe(`em ${viewport.width}px`, () => {
    test.use({ viewport });

    test('não monta o carrossel ao abrir a página', async ({ page }) => {
      const requests = [];
      page.on('request', (request) => requests.push(request.url()));
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // O React é baixado pelas tags, mas o código do carrossel espera a faixa.
      expect(requests.filter((url) => url.includes('SkillsCarousel'))).toEqual([]);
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

  await expect(icons).toHaveCount(32);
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
