import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('mostra as tecnologias com ícone em uma faixa única', async ({ page }) => {
  const skills = page.getByRole('region', { name: 'Habilidades' });
  const list = skills.getByRole('list', { name: 'Tecnologias' });

  await expect(list.getByRole('listitem')).toHaveCount(24);
  await expect(list.getByRole('img', { name: 'TypeScript' })).toHaveAttribute('width', '48');
  await expect(list).toHaveText('');
  await expect(skills.getByRole('term')).toHaveCount(0);
  for (const icon of await list.locator('img').all()) {
    await expect(icon).toHaveJSProperty('complete', true);
    expect(await icon.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
  }
});

test('a faixa não tem título visível', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Habilidades' })).toHaveClass(/visually-hidden/);
});

test('a faixa se move sozinha', async ({ page }) => {
  await expect(page.locator('.marquee-track')).toHaveCSS('animation-name', 'marquee');
  await expect(page.locator('.marquee-track')).toHaveCSS('animation-duration', '80s');
});

test('a faixa fica parada e sem repetição para quem reduz movimentos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await expect(page.locator('.marquee-track')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.marquee ul[aria-hidden]')).toBeHidden();
});
