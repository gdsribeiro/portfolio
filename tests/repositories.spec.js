import { expect, test } from '@playwright/test';

// A lista é HTML fixo, então funciona sem JavaScript.
test.use({ javaScriptEnabled: false });

let items;

test.beforeEach(async ({ page }) => {
  await page.goto('/#projetos');
  items = page.getByRole('list', { name: 'Repositórios' }).locator(':scope > li');
});

test('lista os repositórios em ordem, com o JavaForca por último', async () => {
  await expect(items.getByRole('heading', { level: 3 })).toHaveText([
    'Keep My Secrets Secret (KM2S)',
    'simple-snake-rust',
    'piada-pura-implementada',
    'ResgatistasMQTT',
    'dadojs',
    'Bilro-IFRJ',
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

test('o KM2S tem o link do site, sem indicação de código privado', async () => {
  const km2s = items.filter({ hasText: 'KM2S' });

  await expect(km2s).not.toContainText('código privado');
  await expect(km2s).toContainText('atualizado em 07/2026');
  await expect(km2s).toContainText('Vue');
  await expect(km2s.getByRole('link')).toHaveText(['Site']);
  await expect(km2s.getByRole('link')).toHaveAttribute('href', 'https://km2s.gdsribeiro.com.br');
});

test('o Bilro-IFRJ tem data, linguagem e link para o GitHub', async () => {
  const bilro = items.filter({ hasText: 'Bilro-IFRJ' });

  await expect(bilro).toContainText('atualizado em 12/2022');
  await expect(bilro).toContainText('JavaScript');
  await expect(bilro.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/Diogo2550/Bilro-IFRJ');
});

test('a SARndbox não aparece em Projetos', async ({ page }) => {
  await expect(page.locator('#projetos')).not.toContainText('SARndbox');
});
