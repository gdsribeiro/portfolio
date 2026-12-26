import { expect, test } from '@playwright/test';

test('o Início apresenta nome, foto, cargo, resumo e a seção Sobre', async ({ page }) => {
  await page.goto('/');

  const home = page.getByRole('region', { name: 'Início' });
  const photo = page.getByRole('banner').getByRole('img', { name: 'Foto de Gabriel Ribeiro' });

  await expect(page.getByRole('heading', { level: 1, name: 'Gabriel Ribeiro' })).toBeVisible();
  await expect(photo).toBeVisible();
  await expect(photo).toHaveJSProperty('complete', true);
  expect(await photo.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
  await expect(home.getByText('Desenvolvedor Fullstack', { exact: true })).toBeVisible();
  await expect(home).toContainText('3 anos de experiência');
  await expect(home.getByRole('heading', { name: 'Sobre' })).toBeVisible();
  await expect(home).toContainText('do protótipo à produção');
  await expect(home).toContainText('Dele nasceu o KM2S');
});
