import { expect, test } from '@playwright/test';

const tab = (page, name) => page.getByRole('tab', { name });
const panel = (page, name) => page.getByRole('tabpanel', { name });

test('abre na aba Início', async ({ page }) => {
  await page.goto('/');

  await expect(tab(page, 'Início')).toHaveAttribute('aria-selected', 'true');
  await expect(panel(page, 'Início')).toBeVisible();
  await expect(panel(page, 'Experiência')).toBeHidden();
});

test('clicar em uma aba mostra o painel e atualiza o endereço', async ({ page }) => {
  await page.goto('/');

  await tab(page, 'Experiência').click();

  await expect(panel(page, 'Experiência')).toBeVisible();
  await expect(panel(page, 'Início')).toBeHidden();
  await expect(page).toHaveURL(/#experiencia$/);
});

test('o link direto abre a aba certa', async ({ page }) => {
  await page.goto('/#projetos');

  await expect(tab(page, 'Projetos')).toHaveAttribute('aria-selected', 'true');
  await expect(panel(page, 'Projetos')).toBeVisible();
});

test('o botão voltar retorna à aba anterior', async ({ page }) => {
  await page.goto('/');
  await tab(page, 'Projetos').click();
  await expect(panel(page, 'Projetos')).toBeVisible();

  await page.goBack();

  await expect(panel(page, 'Início')).toBeVisible();
});

test('um endereço desconhecido abre a aba Início', async ({ page }) => {
  await page.goto('/#nao-existe');

  await expect(panel(page, 'Início')).toBeVisible();
});
