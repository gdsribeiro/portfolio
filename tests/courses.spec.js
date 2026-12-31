import { expect, test } from '@playwright/test';

// Alura, por área: cursos, com o mês de conclusão.
const areas = {
  'Back-end': [
    ['Rest com NodeJS: API com Express e MySQL', '01/2021'],
    ['NodeJS: Streaming de dados e Repositório', '06/2021'],
    ['C#: criando sua primeira aplicação', '07/2026'],
  ],
  'Front-end': [
    ['Gulp: automação de tarefas front-end', '01/2021'],
    ['LESS: CSS simples e produtivo', '01/2021'],
    ['Webpack: Manipulando módulos na sua webapp', '02/2021'],
    ['JavaScript: de padrões a uma abordagem funcional', '02/2022'],
    ['JavaScript na Web: manipule o DOM com JavaScript', '01/2021'],
    ['Front-end UI: Efeito paralaxe e carrossel', '05/2021'],
    ['JS na Web: Armazenando dados no navegador', '01/2021'],
    ['Sass: O CSS com superpoderes', '06/2021'],
    ['JS na web: CRUD com JavaScript assíncrono', '01/2021'],
  ],
  DevOps: [
    ['Linux I: conhecendo e utilizando o terminal', '01/2021'],
    ['Linux II: programas, processos e pacotes', '01/2021'],
    ['Windows Prompt: Trabalhando na linha de comando', '01/2021'],
    ['Docker: Criando containers sem dor de cabeça', '07/2021'],
    ['Git e Github: controle e compartilhe seu código', '12/2020'],
    ['Git e Github: estratégias de ramificação, Conflitos e Pull Requests', '01/2021'],
    ['NGINX: servidor Web, Proxy Reverso e API Gateway', '07/2021'],
    ['NGINX: performance, FastCGI e HTTPS', '09/2021'],
  ],
  'UX & Design': [
    ['UX Usability: facilite a vida do seu usuário no mobile', '07/2021'],
    ['UX: entenda a experiência de usuário', '06/2021'],
  ],
  Cloud: [
    ['Amazon EC2: alta disponibilidade e escalabilidade em uma aplicação', '07/2026'],
    ['Amazon VPC: configurando redes na AWS', '07/2026'],
  ],
};

// Escolas sem áreas: a lista aparece direto.
const lists = {
  Anthropic: [['Claude Code in Action', '03/2026']],
  'Curso em Vídeo': [
    ['Java básico', '01/2021'],
    ['Java orientado a objetos', '02/2021'],
    ['MySQL', '06/2021'],
  ],
  'NPI Brasil': [
    ['Montagem, Manutenção e Redes', '05/2014'],
    ['Edição de Vídeos', '12/2014'],
    ['Montagem e Manutenção de Notebooks', '04/2015'],
  ],
};
const schools = ['Anthropic', 'Alura', 'Curso em Vídeo', 'NPI Brasil'];
const certificate = 'https://verify.skilljar.com/c/7jufuped4tvr';

const section = (page) => page.getByRole('region', { name: 'Cursos', exact: true });
const school = (page, name) => section(page).locator('.school').filter({ has: page.getByRole('heading', { level: 3, name, exact: true }) });
const rows = (page) => school(page, 'Alura').locator('details');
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

test('as escolas aparecem em ordem, separadas por uma linha', async ({ page }) => {
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveText(schools);
  for (const name of schools) await expect(school(page, name)).toHaveCSS('border-top-width', '1px');
});

test('a seção não mostra a quantidade de cursos', async ({ page }) => {
  await expect(rows(page)).toHaveCount(5);
  await openAll(page);
  await expect(section(page)).not.toContainText(/\d+ cursos?\b/i);
});

for (const [title, courses] of Object.entries(lists)) {
  test(`os cursos de ${title} aparecem direto, sem precisar abrir`, async ({ page }) => {
    const entry = school(page, title);
    await expect(entry.locator('details')).toHaveCount(0);
    await expect(entry.getByRole('listitem')).toHaveCount(courses.length);
    for (const [index, [name, date]] of courses.entries()) {
      await expect(entry.getByRole('listitem').nth(index).locator('span')).toHaveText([name, date]);
      await expect(entry.getByRole('listitem').nth(index)).toBeVisible();
    }
  });
}

for (const [path, region, text, name] of [
  ['/', 'Cursos', 'Verificar', 'Verificar o certificado Claude Code in Action'],
]) {
  test(`em ${path}, o certificado da Anthropic tem um link para verificar`, async ({ page }) => {
    await page.goto(path);
    const link = page.getByRole('region', { name: region, exact: true }).getByRole('link', { name, exact: true });

    await expect(link).toHaveText(text);
    await expect(link).toHaveAttribute('href', certificate);
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  });
}

test('cada área fechada mostra só o nome e a seta', async ({ page }) => {
  await expect(school(page, 'Alura').getByRole('heading', { level: 4 })).toHaveText(Object.keys(areas));
  for (const [index, name] of Object.keys(areas).entries()) {
    const row = rows(page).nth(index);
    await expect(row.getByRole('list')).toBeHidden();
    await expect(row.locator('summary')).toHaveText(name, { useInnerText: true });
    await expect(row.locator('summary .bi-chevron-down')).toBeVisible();
  }
});

test('não há linhas entre as áreas', async ({ page }) => {
  await expect(rows(page)).toHaveCount(5);
  for (const row of await rows(page).all()) {
    await expect(row).toHaveCSS('border-top-width', '0px');
    await expect(row).toHaveCSS('border-bottom-width', '0px');
  }
});

test('a área fechada tem pelo menos 44px de altura para o clique', async ({ page }) => {
  await expect(rows(page)).toHaveCount(5);
  for (const summary of await rows(page).locator('summary').all()) {
    expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
});

test('cada curso da Alura mostra o mês de conclusão, sem carga horária', async ({ page }) => {
  for (const [index, courses] of Object.values(areas).entries()) {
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
    const cut = await section(page).locator('.school').evaluateAll((all) => all.flatMap((school) => [...school.querySelectorAll('h3, h4, p, span, a')]
      .filter((text) => text.getBoundingClientRect().right > school.getBoundingClientRect().right + 1)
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
