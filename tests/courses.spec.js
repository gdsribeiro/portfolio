import { expect, test } from '@playwright/test';

const alura = {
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
const video = [
  ['Java básico', '01/2021'],
  ['Java orientado a objetos', '02/2021'],
  ['MySQL', '06/2021'],
];

const school = (page, name) => page.locator('#certificacoes .entry').filter({ has: page.getByRole('heading', { name, exact: true }) });
const boxes = (page) => page.locator('#certificacoes details');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('os cursos da Alura ficam em caixas por área, com o mês de conclusão', async ({ page }) => {
  const entry = school(page, 'Alura');
  const groups = Object.entries(alura);

  await expect(entry.getByTestId('period')).toHaveText('novembro de 2020 a julho de 2026');
  await expect(entry.getByTestId('place')).toHaveText(`${groups.flatMap(([, list]) => list).length} cursos`);
  await expect(entry.locator('details')).toHaveCount(groups.length);
  for (const [index, [area, list]] of groups.entries()) {
    const box = entry.locator('details').nth(index);
    await expect(box.locator('summary > span')).toHaveText([area]);
    await expect(box.locator('li')).toHaveText(list.map((course) => course.join(' ')));
  }
});

test('os cursos do Curso em Vídeo ficam direto em lista, sem caixa', async ({ page }) => {
  const entry = school(page, 'Curso em Vídeo');

  await expect(entry.getByTestId('period')).toHaveText('janeiro a junho de 2021');
  await expect(entry.getByTestId('place')).toHaveText(`${video.length} cursos`);
  await expect(entry.locator('details')).toHaveCount(0);
  await expect(entry.getByRole('listitem')).toHaveText(video.map((course) => course.join(' ')));
  for (const course of await entry.getByRole('listitem').all()) {
    await expect(course).toBeVisible();
    await expect(course).toHaveCSS('list-style-type', 'disc');
  }
});

test('os cursos não mostram a carga horária', async ({ page }) => {
  await expect(page.locator('#certificacoes')).not.toContainText(/\d+ ?h/);
});

test('as caixas começam fechadas e abrem com o mouse, sem fechar as outras', async ({ page }) => {
  for (const box of await boxes(page).all()) await expect(box.getByRole('list')).toBeHidden();

  const [first, second] = [boxes(page).nth(0), boxes(page).nth(1)];
  await first.locator('summary').click();
  await second.locator('summary').click();
  await expect(first.getByRole('list')).toBeVisible();
  await expect(second.getByRole('list')).toBeVisible();

  await first.locator('summary').click();
  await expect(first.getByRole('list')).toBeHidden();
});

test('o teclado abre e fecha a caixa, com o foco visível', async ({ page }) => {
  const box = boxes(page).first();
  await box.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(box.getByRole('list')).toBeVisible();
  await expect(box.locator('summary')).toHaveCSS('outline-color', 'rgb(45, 255, 158)');

  await page.keyboard.press('Space');
  await expect(box.getByRole('list')).toBeHidden();
});

for (const [width, font] of [[320, '100%'], [320, '200%'], [768, '100%'], [1440, '100%']]) {
  test(`em ${width}px, com a fonte em ${font}, as caixas abertas cabem na tela`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addStyleTag({ content: `:root { font-size: ${font}; }` });
    await expect(boxes(page)).toHaveCount(5);
    for (const summary of await boxes(page).locator('summary').all()) {
      expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await summary.click();
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const cut = await boxes(page).evaluateAll((all) => all.flatMap((box) => [...box.querySelectorAll('span')]
      .filter((text) => text.getBoundingClientRect().right > box.getBoundingClientRect().right)
      .map((text) => text.textContent)));
    expect(cut).toEqual([]);
  });
}

test('os cursos aparecem em lista com marcadores, com a data logo depois do nome', async ({ page }) => {
  await boxes(page).first().locator('summary').click();
  const course = boxes(page).first().getByRole('listitem').first();

  await expect(course).toHaveCSS('display', 'list-item');
  await expect(course).toHaveCSS('list-style-type', 'disc');
  await expect(course).toHaveText('Rest com NodeJS: API com Express e MySQL 01/2021');
  const [name, date] = [await course.locator('span').first().boundingBox(), await course.locator('span').last().boundingBox()];
  expect(date.x - name.x - name.width).toBeLessThan(12);
});

test('a seção não mostra cursos de cibersegurança', async ({ page }) => {
  await expect(boxes(page)).toHaveCount(5);
  await expect(page.locator('#certificacoes')).not.toContainText(/ciberseguran|security/i);
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('as caixas continuam abrindo', async ({ page }) => {
    const box = boxes(page).first();
    await box.locator('summary').click();
    await expect(box.getByRole('list')).toBeVisible();
  });
});
