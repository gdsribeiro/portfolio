import { expect, test } from '@playwright/test';

async function expectLoaded(icons) {
  for (const icon of await icons.all()) {
    await icon.scrollIntoViewIfNeeded();
    await expect(icon).toHaveJSProperty('complete', true);
    expect(await icon.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
  }
}

test('a stack das experiências tem ícones', async ({ page }) => {
  await page.goto('/#experiencia');
  // O React troca os elementos das tags: espera ele terminar.
  await page.waitForLoadState('networkidle');
  const icons = page.locator('#experiencia [data-testid="stack"] img');

  await expect(icons).toHaveCount(16); // 11 na Duranium e 5 na UFF
  await expectLoaded(icons);
});

test('as linguagens dos projetos têm ícones', async ({ page }) => {
  await page.goto('/#projetos');
  // O React troca os elementos das tags: espera ele terminar.
  await page.waitForLoadState('networkidle');
  const icons = page.locator('#projetos .tag img');

  await expect(icons).toHaveCount(16);
  await expectLoaded(icons);
});

test('os ícones escuros são clareados no fundo escuro', async ({ page }) => {
  await page.goto('/');
  // O carrossel é montado quando a faixa chega perto da tela.
  await page.locator('.marquee').scrollIntoViewIfNeeded();
  await expect(page.locator('.marquee img')).toHaveCount(44);

  for (const name of ['rust', 'flask', 'express', 'github', 'amazonwebservices']) {
    for (const icon of await page.locator(`img[src*="/${name}-original"]`).all()) {
      await expect(icon).toHaveCSS('filter', 'brightness(0) invert(1)');
    }
  }
  for (const name of ['java', 'haskell']) {
    for (const icon of await page.locator(`img[src*="/${name}-original"]`).all()) {
      await expect(icon).toHaveCSS('filter', /brightness/);
    }
  }
});
