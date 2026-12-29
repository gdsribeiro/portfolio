import { expect, test } from '@playwright/test';

const highlightShadow = 'rgba(0, 0, 0, 0.45) 0px 2px 4px 0px, rgba(0, 0, 0, 0.4) 0px 8px 20px 0px';
const highlightEdge = 'rgba(255, 255, 255, 0.09) 0px 1px 0px 0px inset';
const thumbShadow = 'rgba(0, 0, 0, 0.45) 0px 2px 6px 0px';
const repoGlow = 'rgba(45, 255, 158, 0.13) 0px 0px 20px 0px';

const edgeOf = (card) => card.evaluate((element) => {
  const { boxShadow, pointerEvents } = getComputedStyle(element, '::after');
  return { boxShadow, pointerEvents };
});

for (const [device, viewport] of [['desktop', { width: 1440, height: 900 }], ['celular', { width: 390, height: 844 }]]) {
  test.describe(`no ${device}`, () => {
    test.use({ viewport });

    test('os cards de Destaques têm sombra e um fio de luz por cima das fotos', async ({ page }) => {
      await page.goto('/');
      const cards = page.locator('.highlights .card');

      await expect(cards).toHaveCount(6);
      for (const card of await cards.all()) {
        await expect(card).toHaveCSS('box-shadow', highlightShadow);
        // O fio fica numa camada acima do conteúdo, que não pode bloquear o clique na foto.
        expect(await edgeOf(card)).toEqual({ boxShadow: highlightEdge, pointerEvents: 'none' });
      }
    });

    test('as miniaturas dos vídeos têm sombra com os cantos da imagem', async ({ page }) => {
      await page.goto('/');
      const thumbs = page.locator('a[href*="youtube.com"] .video-thumb');

      await expect(thumbs).toHaveCount(6);
      for (const thumb of await thumbs.all()) {
        await expect(thumb).toHaveCSS('box-shadow', thumbShadow);
        await expect(thumb).toHaveCSS('border-radius', '8px');
        await expect(thumb.locator('img')).toHaveCSS('border-radius', '8px');
      }
    });

    test('as miniaturas das fotos têm sombra com os cantos da imagem, e a foto do topo não', async ({ page }) => {
      await page.goto('/');
      const thumbs = page.locator('#destaques .thumbs img');

      // No celular, as três fotos do topo dos cards também são miniaturas.
      await expect(thumbs).toHaveCount(page.viewportSize().width < 700 ? 13 : 10);
      for (const thumb of await thumbs.all()) {
        await expect(thumb).toHaveCSS('box-shadow', thumbShadow);
        await expect(thumb).toHaveCSS('border-radius', '8px');
      }
      for (const photo of await page.locator('.photo-main img').all()) {
        await expect(photo).toHaveCSS('box-shadow', 'none');
      }
    });

    test('os cards de Projetos têm brilho verde', async ({ page }) => {
      await page.goto('/');

      for (const card of await page.locator('.repo-card').all()) {
        await expect(card).toHaveCSS('box-shadow', repoGlow);
      }
    });
  });
}

test('nenhum outro elemento ganha sombra', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  const others = await page.locator('body *').evaluateAll((elements) => elements
    .filter((element) => !element.matches('.highlights .card, .video-thumb, .thumbs img, .repo-card, .identity-photo'))
    .filter((element) => [null, '::before', '::after']
      .some((pseudo) => getComputedStyle(element, pseudo).boxShadow !== 'none'))
    .map((element) => element.outerHTML.slice(0, 80)));

  expect(others).toEqual([]);
});

test('o foco continua visível nas miniaturas das fotos', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('#destaques .thumbs button').first();
  await button.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');

  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('outline-style', 'solid');
  await expect(button).toHaveCSS('outline-color', 'rgb(45, 255, 158)');
});

test('os cards não reagem ao passar o mouse', async ({ page }) => {
  await page.goto('/');

  for (const [selector, shadow] of [['.highlights .card', highlightShadow], ['.repo-card', repoGlow]]) {
    const card = page.locator(selector).first();
    await card.hover();
    await expect(card).toHaveCSS('box-shadow', shadow);
    await expect(card).toHaveCSS('transform', 'none');
  }
});
