import { expect, test } from '@playwright/test';

// A lista é HTML fixo, então funciona sem JavaScript.
test.use({ javaScriptEnabled: false });

let items;

test.beforeEach(async ({ page }) => {
  await page.goto('/#projetos');
  items = page.getByRole('list', { name: 'Repositórios' }).locator(':scope > li');
});

test('lista os repositórios em ordem, com o JavaForca por último', async () => {
  await expect(items.getByRole('heading', { level: 4 })).toHaveText([
    'simple-snake-rust',
    'piada-pura-implementada',
    'ResgatistasMQTT',
    'dadojs',
    'Linguagens Formais e Teoria da Computação',
    'Agenda telefônica',
    'pre-processador',
    'TAD_MaxHeap',
    'LancaBolinhas',
    'JavaForca',
  ]);
});

test('cada item tem data, linguagem e link para o GitHub', async () => {
  const snake = items.filter({ hasText: 'simple-snake-rust' });

  await expect(snake).toContainText('atualizado em 03/2025');
  await expect(snake).toContainText('Rust');
  await expect(snake.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/gdsribeiro/simple-snake-rust',
  );
});

test('agrupa a agenda telefônica e os trabalhos de linguagens formais', async () => {
  await expect(items.filter({ hasText: 'Agenda telefônica' }).getByRole('link')).toHaveText([
    'lp-agenda-telefonica',
    'lp-agenda-telefonica2',
  ]);
  await expect(items.filter({ hasText: 'Linguagens Formais' }).getByRole('link')).toHaveText([
    'lftc-automato-gramatica',
    'lftc-GLC-AP',
  ]);
});
