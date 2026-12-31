import { expect, test } from '@playwright/test';

// Na Vercel, o 404.html da saída do build responde a todo endereço que não
// existe. O preview do Vite imita esse comportamento (ver vite.config.js).
for (const path of ['/nao-existe', '/um/caminho/fundo']) {
  test(`o endereço ${path} mostra a página 404 do site`, async ({ page }) => {
    const response = await page.goto(path);

    expect(response.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página não encontrada');
    // O estilo do site chega mesmo em um caminho com mais de um nível.
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(5, 8, 10)');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });
}

test('o link da página 404 leva ao Início', async ({ page }) => {
  await page.goto('/nao-existe');

  await page.getByRole('link', { name: 'Ir para o Início' }).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gabriel Ribeiro');
});

test('a página 404 cabe na tela do celular', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/nao-existe');

  await expect(page.getByRole('link', { name: 'Ir para o Início' })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('a página 404 fala os dois idiomas e leva às duas páginas iniciais', async ({ page }) => {
  await page.goto('/en/nope');

  const english = page.locator('[lang="en"]');
  await expect(english).toContainText('Page not found');
  await english.getByRole('link', { name: 'Go to Home' }).click();
  await expect(page).toHaveURL('/en/');
});
