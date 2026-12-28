import { expect, test } from '@playwright/test';

// Área: assuntos visíveis com a linha fechada e cursos, com escola e conclusão.
const areas = {
  'Back-end': ['Node.js, Java, MySQL e C#', [
    ['Rest com NodeJS: API com Express e MySQL', 'Alura, 01/2021'],
    ['NodeJS: Streaming de dados e Repositório', 'Alura, 06/2021'],
    ['C#: criando sua primeira aplicação', 'Alura, 07/2026'],
    ['Java básico', 'Curso em Vídeo, 01/2021'],
    ['Java orientado a objetos', 'Curso em Vídeo, 02/2021'],
    ['MySQL', 'Curso em Vídeo, 06/2021'],
  ]],
  'Front-end': ['JavaScript, Sass, LESS, Webpack e Gulp', [
    ['Gulp: automação de tarefas front-end', 'Alura, 01/2021'],
    ['LESS: CSS simples e produtivo', 'Alura, 01/2021'],
    ['Webpack: Manipulando módulos na sua webapp', 'Alura, 02/2021'],
    ['JavaScript: de padrões a uma abordagem funcional', 'Alura, 02/2022'],
    ['JavaScript na Web: manipule o DOM com JavaScript', 'Alura, 01/2021'],
    ['Front-end UI: Efeito paralaxe e carrossel', 'Alura, 05/2021'],
    ['JS na Web: Armazenando dados no navegador', 'Alura, 01/2021'],
    ['Sass: O CSS com superpoderes', 'Alura, 06/2021'],
    ['JS na web: CRUD com JavaScript assíncrono', 'Alura, 01/2021'],
  ]],
  DevOps: ['Linux, Windows, Docker, Git e NGINX', [
    ['Linux I: conhecendo e utilizando o terminal', 'Alura, 01/2021'],
    ['Linux II: programas, processos e pacotes', 'Alura, 01/2021'],
    ['Windows Prompt: Trabalhando na linha de comando', 'Alura, 01/2021'],
    ['Docker: Criando containers sem dor de cabeça', 'Alura, 07/2021'],
    ['Git e Github: controle e compartilhe seu código', 'Alura, 12/2020'],
    ['Git e Github: estratégias de ramificação, Conflitos e Pull Requests', 'Alura, 01/2021'],
    ['NGINX: servidor Web, Proxy Reverso e API Gateway', 'Alura, 07/2021'],
    ['NGINX: performance, FastCGI e HTTPS', 'Alura, 09/2021'],
  ]],
  'UX & Design': ['Usabilidade e experiência do usuário', [
    ['UX Usability: facilite a vida do seu usuário no mobile', 'Alura, 07/2021'],
    ['UX: entenda a experiência de usuário', 'Alura, 06/2021'],
  ]],
  Cloud: ['Amazon EC2 e Amazon VPC', [
    ['Amazon EC2: alta disponibilidade e escalabilidade em uma aplicação', 'Alura, 07/2026'],
    ['Amazon VPC: configurando redes na AWS', 'Alura, 07/2026'],
  ]],
};

const section = (page) => page.getByRole('region', { name: 'Cursos', exact: true });
const rows = (page) => section(page).locator('details');
const openAll = async (page) => {
  for (const summary of await rows(page).locator('summary').all()) await summary.click();
};

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('os cursos têm seção própria, a última da página, depois das certificações', async ({ page }) => {
  await expect(page.locator('#certificacoes + section')).toHaveAccessibleName('Cursos');
  await expect(page.locator('main > section').last()).toHaveAccessibleName('Cursos');
});

test('cada área mostra os assuntos e a quantidade antes de abrir', async ({ page }) => {
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveText(Object.keys(areas));
  for (const [index, [topics, courses]] of Object.values(areas).entries()) {
    const row = rows(page).nth(index);
    await expect(row.getByRole('list')).toBeHidden();
    await expect(row.locator('.course-topics')).toHaveText(topics);
    await expect(row.locator('.course-topics')).toBeVisible();
    await expect(row.locator('.course-count')).toHaveText(`${courses.length} cursos`);
    await expect(row.locator('.course-count')).toBeVisible();
  }
});

test('cada curso mostra a escola e o mês de conclusão, sem carga horária', async ({ page }) => {
  for (const [index, [, courses]] of Object.values(areas).entries()) {
    await expect(rows(page).nth(index).locator('li > span:first-child')).toHaveText(courses.map(([name]) => name));
    await expect(rows(page).nth(index).locator('li > span:last-child')).toHaveText(courses.map(([, info]) => info));
  }
  await expect(section(page)).not.toContainText(/\d+ ?h\b|ciberseguran|security/i);
});

test('as áreas abrem com o mouse, sem fechar as outras', async ({ page }) => {
  const [first, second] = [rows(page).nth(0), rows(page).nth(1)];
  await first.locator('summary').click();
  await second.locator('summary').click();
  await expect(first.getByRole('list')).toBeVisible();
  await expect(second.getByRole('list')).toBeVisible();

  await first.locator('summary').click();
  await expect(first.getByRole('list')).toBeHidden();
});

test('o teclado abre e fecha a área, com o foco visível', async ({ page }) => {
  const row = rows(page).first();
  await row.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(row.getByRole('list')).toBeVisible();
  await expect(row.locator('summary')).toHaveCSS('outline-color', 'rgb(45, 255, 158)');

  await page.keyboard.press('Space');
  await expect(row.getByRole('list')).toBeHidden();
});

for (const [width, columns] of [[1440, 2], [390, 1]]) {
  test(`em ${width}px a linha ocupa a largura toda e os cursos ficam em ${columns} coluna(s)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openAll(page);
    const title = await section(page).getByRole('heading', { level: 2 }).boundingBox();
    const row = await rows(page).first().boundingBox();
    const lefts = await rows(page).first().locator('li').evaluateAll((items) => items.map((item) => item.getBoundingClientRect().left));

    expect(row.width).toBeCloseTo(title.width, 0);
    expect(new Set(lefts).size).toBe(columns);
  });
}

for (const [width, font] of [[320, '100%'], [320, '200%'], [768, '100%'], [1440, '100%']]) {
  test(`em ${width}px, com a fonte em ${font}, os cursos abertos cabem na tela`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addStyleTag({ content: `:root { font-size: ${font}; }` });
    await expect(rows(page)).toHaveCount(5);
    await openAll(page);

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const cut = await rows(page).evaluateAll((all) => all.flatMap((row) => [...row.querySelectorAll('h3, p, span')]
      .filter((text) => text.getBoundingClientRect().right > row.getBoundingClientRect().right + 1)
      .map((text) => text.textContent)));
    expect(cut).toEqual([]);
  });
}

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('as áreas continuam abrindo', async ({ page }) => {
    const row = rows(page).first();
    await row.locator('summary').click();
    await expect(row.getByRole('list')).toBeVisible();
  });
});
