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

// Cards com um só repositório: a tag acompanha a stack na mesma linha.
const singleRepo = ['piada-pura-implementada', 'ResgatistasMQTT', 'pre-processador', 'TAD_MaxHeap', 'LancaBolinhas'];

test('a tag vem depois da stack, na mesma linha', async ({ page }) => {
  // Sem o #projetos, para a rolagem suave não mexer nas medidas.
  await page.goto('/');

  for (const title of singleRepo) {
    const stack = await card(page, title).locator('small', { has: page.locator('img') }).boundingBox();
    const tag = await card(page, title).getByTestId('course').boundingBox();

    expect(tag.x).toBeGreaterThan(stack.x + stack.width);
    expect(Math.abs(tag.y + tag.height / 2 - (stack.y + stack.height / 2))).toBeLessThan(6);
  }
});

test('com dois repositórios, a tag fica no fim do card', async ({ page }) => {
  // Sem o #projetos, para a rolagem suave não mexer nas medidas.
  await page.goto('/');

  for (const title of ['Linguagens Formais e Teoria da Computação', 'Agenda telefônica']) {
    const last = await card(page, title).locator('p').last().boundingBox();
    const tag = await card(page, title).getByTestId('course').boundingBox();

    expect(tag.y).toBeGreaterThanOrEqual(last.y + last.height);
  }
});

// Razão de contraste da WCAG entre duas cores "rgb(r, g, b)".
function contrast(first, second) {
  const luminance = (color) => {
    const [r, g, b] = color.match(/\d+/g).slice(0, 3).map((value) => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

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
