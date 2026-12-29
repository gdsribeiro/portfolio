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
    'Este portfólio',
    'Keep My Secrets Secret (KM2S)',
    'Jogo da cobrinha em Rust',
    'PIADA PURA',
    'Resgatistas MQTT',
    'DadoJS',
    'Bilros e Algoritmos',
    'Conversores de autômatos e gramáticas',
    'Agenda telefônica em dois paradigmas',
    'Pré-processador de C/C++',
    'Max-heap genérica em C',
    'Lança Bolinhas',
    'Jogo da forca em Java',
  ]);
});

test('cada item tem data, linguagem e link para o GitHub', async ({ page }) => {
  const snake = card(page, 'Jogo da cobrinha em Rust');

  await expect(snake).toContainText('atualizado em 03/2025');
  await expect(snake).toContainText('Rust');
  await expect(snake.getByRole('link', { name: 'simple-snake-rust no GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/gdsribeiro/simple-snake-rust',
  );
});

test('o portfólio tem data, stack e link para o GitHub', async ({ page }) => {
  const portfolio = card(page, 'Este portfólio');

  await expect(portfolio).toContainText('atualizado em 12/2026');
  await expect(portfolio.getByRole('list', { name: 'Stack' }).getByRole('listitem')).toHaveText(['JavaScript', 'React', 'SCSS', 'Claude Code']);
  await expect(portfolio.getByRole('link', { name: 'portfolio no GitHub' })).toHaveAttribute('href', 'https://github.com/gdsribeiro/portfolio');
});

test('cada tag do portfólio tem a sua cor, com contraste legível', async ({ page }) => {
  const tags = await card(page, 'Este portfólio').getByRole('list', { name: 'Stack' }).getByRole('listitem').all();
  const colors = [];

  for (const tag of tags) {
    const [color, border, background] = await tag.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.color, style.borderTopColor, getComputedStyle(element.closest('.card')).backgroundColor];
    });

    expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
    colors.push(border);
  }
  expect(new Set(colors).size).toBe(4);
});

test('agrupa a agenda telefônica e os trabalhos de linguagens formais', async ({ page }) => {
  await expect(card(page, 'Agenda telefônica em dois paradigmas').getByRole('link')).toHaveText([
    'lp-agenda-telefonica',
    'lp-agenda-telefonica2',
  ]);
  await expect(card(page, 'Conversores de autômatos e gramáticas').getByRole('link')).toHaveText([
    'lftc-automato-gramatica',
    'lftc-GLC-AP',
  ]);
});

test('cada link de repositório mostra o nome do repositório e o ícone do GitHub', async () => {
  const links = items.locator('a[href^="https://github.com/"]');

  await expect(links).toHaveCount(14);
  for (const link of await links.all()) {
    const name = (await link.getAttribute('href')).split('/').at(-1);

    await expect(link).toHaveText(name);
    // O nome visível faz parte do nome acessível, que continua dizendo o destino.
    await expect(link).toHaveAccessibleName(`${name} no GitHub`);
    await expect(link.locator('i.bi-github')).toHaveAttribute('aria-hidden', 'true');
  }
});

for (const font of ['100%', '200%']) {
  test(`em 320px, com a fonte em ${font}, os nomes dos repositórios cabem nos cards`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.evaluate((size) => { document.documentElement.style.fontSize = size; }, font);

    // O card esconde o que passa da borda, então a rolagem da página não basta.
    const cut = await items.locator('.repo a').evaluateAll((links) => links
      .filter((link) => {
        const card = link.closest('.card');
        const limit = card.getBoundingClientRect().right - parseFloat(getComputedStyle(card).paddingRight);
        const range = document.createRange();
        range.selectNodeContents(link);
        return range.getBoundingClientRect().right > limit + 0.5;
      })
      .map((link) => link.textContent.trim()));

    expect(cut).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test('o KM2S tem o link do site, sem indicação de código privado', async () => {
  const km2s = items.filter({ hasText: 'KM2S' });

  await expect(km2s).not.toContainText('código privado');
  await expect(km2s).toContainText('atualizado em 07/2026');
  await expect(km2s.getByRole('listitem')).toHaveCount(0);
  await expect(km2s.getByRole('link')).toHaveText(['Site']);
  await expect(km2s.getByRole('link')).toHaveAttribute('href', 'https://km2s.gdsribeiro.com.br');
  await expect(km2s.locator('.bi-github')).toHaveCount(0);
});

test('o Bilros e Algoritmos tem data, linguagem e link para o GitHub', async ({ page }) => {
  const bilro = card(page, 'Bilros e Algoritmos');

  await expect(bilro).toContainText('atualizado em 12/2022');
  await expect(bilro).toContainText('JavaScript');
  await expect(bilro.getByRole('link', { name: 'Bilro-IFRJ no GitHub' })).toHaveAttribute('href', 'https://github.com/Diogo2550/Bilro-IFRJ');
});

test('a SARndbox não aparece em Projetos', async ({ page }) => {
  await expect(page.locator('#projetos')).not.toContainText('SARndbox');
});

const courses = {
  'PIADA PURA': 'Tópicos Especiais em Redes e Sistemas Distribuídos',
  'Resgatistas MQTT': 'Sistemas Distribuídos',
  'Conversores de autômatos e gramáticas': 'Linguagens Formais e Teoria da Computação',
  'Agenda telefônica em dois paradigmas': 'Linguagens de Programação',
  'Pré-processador de C/C++': 'Linguagens de Programação',
  'Max-heap genérica em C': 'Estrutura de Dados',
  'Lança Bolinhas': 'Tópicos Especiais em Computação',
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
  const resgatistas = card(page, 'Resgatistas MQTT');

  const course = await size(resgatistas.getByTestId('course'));
  const stack = await size(resgatistas.getByRole('listitem').filter({ hasText: 'MQTT' }));

  expect(course).toBe(12);
  expect(course).toBeLessThan(stack);
});
