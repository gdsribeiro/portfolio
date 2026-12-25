import { expect, test } from '@playwright/test';

test('a página inicial abre com o nome e o CSS compilado', async ({ page }) => {
  const stylesheet = page.waitForResponse('**/css/main.css');

  await page.goto('/');

  expect((await stylesheet).ok()).toBe(true);
  await expect(page).toHaveTitle(/Gabriel Ribeiro/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gabriel Ribeiro');
});
