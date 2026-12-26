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
  const icons = page.locator('#experiencia [data-testid="stack"] img');

  await expect(icons).toHaveCount(3); // Python, Vue.js e Flask
  await expectLoaded(icons);
});

test('as linguagens dos projetos têm ícones', async ({ page }) => {
  await page.goto('/#projetos');
  const icons = page.locator('#projetos small img');

  await expect(icons).toHaveCount(13);
  await expectLoaded(icons);
});
