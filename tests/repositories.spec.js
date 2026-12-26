import { expect, test } from '@playwright/test';

const api = 'https://api.github.com/users/gdsribeiro/repos?per_page=100';

const repo = (name, pushedAt, extra = {}) => ({
  name,
  description: `Descrição de ${name}`,
  language: 'Java',
  pushed_at: `${pushedAt}T12:00:00Z`,
  html_url: `https://github.com/gdsribeiro/${name}`,
  ...extra,
});

const list = (page) => page.getByRole('list', { name: 'Repositórios' }).getByRole('listitem');
const fallback = (page) => page.getByRole('link', { name: 'Ver repositórios no GitHub' });

async function openWith(page, repos) {
  await page.route(api, (route) => route.fulfill({ json: repos }));
  await page.goto('/#projetos');
}

test('mostra só os repositórios escolhidos, com os dados do GitHub', async ({ page }) => {
  await openWith(page, [
    repo('dadojs', '2023-10-30', { language: 'JavaScript' }),
    repo('nao-escolhido', '2026-01-01'),
    repo('simple-snake-rust', '2025-03-01', { description: null, language: 'Rust' }),
  ]);

  await expect(list(page)).toHaveCount(2);
  await expect(list(page).nth(0).getByRole('heading', { level: 4 })).toHaveText('simple-snake-rust');
  await expect(list(page).nth(0)).toContainText('Rust');
  await expect(list(page).nth(0)).toContainText('atualizado em 03/2025');
  await expect(list(page).nth(0)).not.toContainText('null');
  await expect(list(page).nth(1)).toContainText('Descrição de dadojs');
  await expect(list(page).nth(1).getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/gdsribeiro/dadojs',
  );
  await expect(fallback(page)).toBeHidden();
});

test('agrupa a agenda telefônica e os trabalhos de linguagens formais', async ({ page }) => {
  await openWith(page, [
    repo('lp-agenda-telefonica', '2021-08-26'),
    repo('lp-agenda-telefonica2', '2021-09-20', { language: 'Haskell' }),
    repo('lftc-automato-gramatica', '2022-05-19'),
    repo('lftc-GLC-AP', '2022-06-01'),
  ]);

  await expect(list(page)).toHaveCount(2);

  const phonebook = list(page).filter({ hasText: 'Agenda telefônica' });
  await expect(phonebook.getByRole('link', { name: 'lp-agenda-telefonica', exact: true })).toBeVisible();
  await expect(phonebook.getByRole('link', { name: 'lp-agenda-telefonica2' })).toBeVisible();
  await expect(list(page).filter({ hasText: 'Linguagens Formais' }).getByRole('link')).toHaveCount(2);
});

test('o JavaForca fica por último e o Resgatistas cita sistemas distribuídos', async ({ page }) => {
  await openWith(page, [
    repo('JavaForca', '2026-01-01'),
    repo('ResgatistasMQTT', '2023-12-04', { description: null }),
    repo('LancaBolinhas', '2021-05-01'),
  ]);

  await expect(list(page).last()).toContainText('JavaForca');
  await expect(list(page).last()).toContainText('ensino médio');
  await expect(list(page).filter({ hasText: 'ResgatistasMQTT' })).toContainText('Sistemas Distribuídos');
});

test('se o GitHub falhar, mantém o link para o perfil', async ({ page }) => {
  await page.route(api, (route) => route.fulfill({ status: 403, json: {} }));
  const response = page.waitForResponse(api);

  await page.goto('/#projetos');
  await response;

  await expect(fallback(page)).toBeVisible();
  await expect(list(page)).toHaveCount(0);
});
