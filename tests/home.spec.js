import { expect, test } from '@playwright/test';

test('a página inicial abre com o nome e o CSS compilado', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Gabriel Ribeiro/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gabriel Ribeiro');
  await expect(page.locator('body')).toHaveCSS('font-family', /Familjen Grotesk/);
});
