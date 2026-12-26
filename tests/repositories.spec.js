import { expect, test } from '@playwright/test';

const api = 'https://api.github.com/users/gdsribeiro/repos?per_page=100';

const repo = (name, extra = {}) => ({
  name,
  description: `Descrição de ${name}`,
  language: 'JavaScript',
  pushed_at: '2023-10-30T12:00:00Z',
  html_url: `https://github.com/gdsribeiro/${name}`,
  ...extra,
});

const list = (page) => page.getByRole('list', { name: 'Repositórios' }).getByRole('listitem');
const fallback = (page) => page.getByRole('link', { name: 'Ver repositórios no GitHub' });

test('mostra só os repositórios escolhidos, do mais recente para o mais antigo', async ({ page }) => {
  await page.route(api, (route) => route.fulfill({
    json: [
      repo('dadojs'),
      repo('nao-escolhido'),
      repo('simple-snake-rust', { description: null, language: 'Rust', pushed_at: '2025-03-01T12:00:00Z' }),
    ],
  }));

  await page.goto('/#projetos');

  await expect(list(page)).toHaveCount(2);
  await expect(list(page).nth(0)).toContainText('simple-snake-rust');
  await expect(list(page).nth(0)).toContainText('Rust · atualizado em 03/2025');
  await expect(list(page).nth(0)).not.toContainText('null');
  await expect(list(page).nth(1)).toContainText('Descrição de dadojs');
  await expect(list(page).nth(1).getByRole('link', { name: 'dadojs' })).toHaveAttribute(
    'href',
    'https://github.com/gdsribeiro/dadojs',
  );
  await expect(fallback(page)).toBeHidden();
});

test('se o GitHub falhar, mantém o link para o perfil', async ({ page }) => {
  await page.route(api, (route) => route.fulfill({ status: 403, json: {} }));
  const response = page.waitForResponse(api);

  await page.goto('/#projetos');
  await response;

  await expect(fallback(page)).toBeVisible();
  await expect(list(page)).toHaveCount(0);
});
