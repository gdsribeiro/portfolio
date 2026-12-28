import { expect, test } from '@playwright/test';

const alura = {
  'Back-end': [26, [
    ['Rest com NodeJS: API com Express e MySQL', '8h, 01/2021'],
    ['NodeJS: Streaming de dados e Repositório', '10h, 06/2021'],
    ['C#: criando sua primeira aplicação', '8h, 07/2026'],
  ]],
  'Front-end': [74, [
    ['Gulp: automação de tarefas front-end', '10h, 01/2021'],
    ['LESS: CSS simples e produtivo', '6h, 01/2021'],
    ['Webpack: Manipulando módulos na sua webapp', '8h, 02/2021'],
    ['JavaScript: de padrões a uma abordagem funcional', '10h, 02/2022'],
    ['JavaScript na Web: manipule o DOM com JavaScript', '6h, 01/2021'],
    ['Front-end UI: Efeito paralaxe e carrossel', '8h, 05/2021'],
    ['JS na Web: Armazenando dados no navegador', '8h, 01/2021'],
    ['Sass: O CSS com superpoderes', '10h, 06/2021'],
    ['JS na web: CRUD com JavaScript assíncrono', '8h, 01/2021'],
  ]],
  DevOps: [55, [
    ['Linux I: conhecendo e utilizando o terminal', '4h, 01/2021'],
    ['Linux II: programas, processos e pacotes', '8h, 01/2021'],
    ['Windows Prompt: Trabalhando na linha de comando', '5h, 01/2021'],
    ['Docker: Criando containers sem dor de cabeça', '10h, 07/2021'],
    ['Git e Github: controle e compartilhe seu código', '6h, 12/2020'],
    ['Git e Github: estratégias de ramificação, Conflitos e Pull Requests', '8h, 01/2021'],
    ['NGINX: servidor Web, Proxy Reverso e API Gateway', '6h, 07/2021'],
    ['NGINX: performance, FastCGI e HTTPS', '8h, 09/2021'],
  ]],
  'UX & Design': [18, [
    ['UX Usability: facilite a vida do seu usuário no mobile', '10h, 07/2021'],
    ['UX: entenda a experiência de usuário', '8h, 06/2021'],
  ]],
  Cibersegurança: [14, [
    ['Cibersegurança: Fundamentos e práticas integradas', '12h, 07/2026'],
    ['Carreira Cloud Security: Boas-vindas e primeiros passos', '2h, 07/2026'],
  ]],
  Cloud: [16, [
    ['Amazon EC2: alta disponibilidade e escalabilidade em uma aplicação', '8h, 07/2026'],
    ['Amazon VPC: configurando redes na AWS', '8h, 07/2026'],
  ]],
};
const video = {
  'Java e banco de dados': [120, [
    ['Java básico', '40h, 01/2021'],
    ['Java orientado a objetos', '40h, 02/2021'],
    ['MySQL', '40h, 06/2021'],
  ]],
};

const school = (page, name) => page.locator('#certificacoes .entry').filter({ has: page.getByRole('heading', { name, exact: true }) });
const boxes = (page) => page.locator('#certificacoes details');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

for (const [name, period, areas] of [
  ['Alura', 'novembro de 2020 a julho de 2026', alura],
  ['Curso em Vídeo', 'janeiro a junho de 2021', video],
]) {
  test(`os cursos de ${name} ficam em caixas por área, com carga horária e conclusão`, async ({ page }) => {
    const entry = school(page, name);
    const groups = Object.entries(areas);
    const courses = groups.flatMap(([, [, list]]) => list);
    const total = groups.reduce((sum, [, [hours]]) => sum + hours, 0);

    await expect(entry.getByTestId('period')).toHaveText(period);
    await expect(entry.getByTestId('place')).toHaveText(`${courses.length} cursos, ${total} horas`);
    await expect(entry.locator('details')).toHaveCount(groups.length);
    for (const [index, [area, [hours, list]]] of groups.entries()) {
      const box = entry.locator('details').nth(index);
      await expect(box.locator('summary > span')).toHaveText([area, `${hours}h`]);
      await expect(box.locator('li > span:first-child')).toHaveText(list.map(([course]) => course));
      await expect(box.locator('li > span:last-child')).toHaveText(list.map(([, details]) => details));
      expect(list.reduce((sum, [, details]) => sum + parseInt(details, 10), 0)).toBe(hours);
    }
  });
}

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
    await expect(boxes(page)).toHaveCount(7);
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

test('no celular a carga horária fica sempre abaixo do nome do curso', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const summary of await boxes(page).locator('summary').all()) await summary.click();

  const beside = await boxes(page).locator('li').evaluateAll((items) => items
    .filter(({ firstElementChild: name, lastElementChild: info }) => info.getBoundingClientRect().top < name.getBoundingClientRect().bottom - 1)
    .map((item) => item.textContent));
  expect(beside).toEqual([]);
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('as caixas continuam abrindo', async ({ page }) => {
    const box = boxes(page).first();
    await box.locator('summary').click();
    await expect(box.getByRole('list')).toBeVisible();
  });
});
