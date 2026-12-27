import { expect, test } from '@playwright/test';
import { contrast } from './helpers.js';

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

const courses = {
  'piada-pura-implementada': 'Tópicos Especiais em Redes e Sistemas Distribuídos',
  ResgatistasMQTT: 'Sistemas Distribuídos',
  'Linguagens Formais e Teoria da Computação': 'Linguagens Formais e Teoria da Computação',
  'Agenda telefônica': 'Linguagens de Programação',
  'pre-processador': 'Linguagens de Programação',
  TAD_MaxHeap: 'Estrutura de Dados',
  LancaBolinhas: 'Tópicos Especiais em Computação',
};

const card = (page, title) => items.filter({ has: page.getByRole('heading', { name: title, exact: true }) });

test('os trabalhos de disciplinas têm uma tag com o nome da disciplina', async ({ page }) => {
  for (const [title, course] of Object.entries(courses)) {
    await expect(card(page, title).getByTestId('course')).toHaveText(course);
  }
  await expect(items.getByTestId('course')).toHaveCount(Object.keys(courses).length);
});

test('a tag da disciplina cabe no card em tela estreita', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });

  for (const title of Object.keys(courses)) {
    const box = await card(page, title).boundingBox();
    const tag = await card(page, title).getByTestId('course').boundingBox();

    expect(tag.x).toBeGreaterThanOrEqual(box.x);
    expect(tag.x + tag.width).toBeLessThanOrEqual(box.x + box.width);
  }
});

test('a tag da disciplina fica em uma linha própria, encostada no fim do card', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Sem o #projetos, para a rolagem suave não mexer nas medidas.
  await page.goto('/');

  for (const title of Object.keys(courses)) {
    const { isLast, bottom, gap } = await card(page, title).getByTestId('course').evaluate((tag) => {
      const box = tag.closest('li').getBoundingClientRect();
      return {
        isLast: tag === tag.parentElement.lastElementChild,
        bottom: box.bottom - tag.getBoundingClientRect().bottom,
        gap: tag.getBoundingClientRect().top - tag.previousElementSibling.getBoundingClientRect().bottom,
      };
    });

    expect(isLast, title).toBe(true);
    expect(bottom, title).toBeCloseTo(25, 0); // padding e borda do card
    expect(gap, title).toBeGreaterThanOrEqual(8);
  }
});

test('cada disciplina tem a sua cor, com contraste legível', async ({ page }) => {
  const colors = new Map();

  for (const [title, course] of Object.entries(courses)) {
    const [color, background] = await card(page, title).getByTestId('course').evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.color, style.backgroundColor];
    });

    expect(contrast(color, background), course).toBeGreaterThanOrEqual(4.5);
    if (colors.has(course)) expect(background).toBe(colors.get(course));
    colors.set(course, background);
  }
  expect(new Set(colors.values()).size).toBe(colors.size);
});

test('a tag da disciplina usa uma fonte menor que a das tags de stack', async ({ page }) => {
  const size = (locator) => locator.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
  const resgatistas = card(page, 'ResgatistasMQTT');

  const course = await size(resgatistas.getByTestId('course'));
  const stack = await size(resgatistas.getByRole('listitem').filter({ hasText: 'MQTT' }));

  expect(course).toBe(12);
  expect(course).toBeLessThan(stack);
});
