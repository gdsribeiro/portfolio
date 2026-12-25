import { expect, test } from '@playwright/test';

// As abas são só HTML e CSS.
test.use({ javaScriptEnabled: false });

const link = (page, name) => page.getByRole('link', { name });
const panel = (page, name) => page.getByRole('region', { name });
const activeBackground = 'rgb(255, 255, 255)';

test('abre na aba Início', async ({ page }) => {
  await page.goto('/');

  await expect(panel(page, 'Início')).toBeVisible();
  await expect(panel(page, 'Experiência')).toBeHidden();
  await expect(link(page, 'Início')).toHaveCSS('background-color', activeBackground);
});

test('clicar em uma aba mostra o painel e a destaca', async ({ page }) => {
  await page.goto('/');

  await link(page, 'Experiência').click();

  await expect(panel(page, 'Experiência')).toBeVisible();
  await expect(panel(page, 'Início')).toBeHidden();
  await expect(page).toHaveURL(/#experiencia$/);
  await expect(link(page, 'Experiência')).toHaveCSS('background-color', activeBackground);
  await expect(link(page, 'Início')).not.toHaveCSS('background-color', activeBackground);
});

test('o link direto abre a aba certa', async ({ page }) => {
  await page.goto('/#projetos');

  await expect(panel(page, 'Projetos')).toBeVisible();
  await expect(link(page, 'Projetos')).toHaveCSS('background-color', activeBackground);
});

test('o botão voltar retorna à aba anterior', async ({ page }) => {
  await page.goto('/');
  await link(page, 'Projetos').click();
  await expect(panel(page, 'Projetos')).toBeVisible();

  await page.goBack();

  await expect(panel(page, 'Início')).toBeVisible();
});

test('um endereço desconhecido abre a aba Início', async ({ page }) => {
  await page.goto('/#nao-existe');

  await expect(panel(page, 'Início')).toBeVisible();
});
