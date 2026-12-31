import { expect, test } from '@playwright/test';

// Do mais recente para o mais antigo, pela data de início.
const titles = [
  'Estágio em Engenharia de Software',
  'Programador Júnior em projeto de PD&I',
];

let items;

test.beforeEach(async ({ page }) => {
  await page.goto('/#experiencia');
  items = page.getByRole('list', { name: 'Linha do tempo' }).locator(':scope > li');
});

test('mostra só os empregos em ordem, sem classificação nem o KM2S', async () => {
  await expect(items.getByRole('heading', { level: 3 })).toHaveText(titles);
  await expect(items.getByTestId('type')).toHaveCount(0);
  await expect(items.filter({ hasText: 'KM2S' })).toHaveCount(0);
});

test('todo item tem período e entregas', async () => {
  for (let index = 0; index < titles.length; index++) {
    await expect(items.nth(index).getByTestId('period')).toHaveText(/20\d\d/);
    await expect(items.nth(index).getByTestId('deliveries').getByRole('listitem').first()).toBeVisible();
  }
});

test('o período fica à direita do conteúdo no desktop e depois do título e da instituição no celular', async ({ page }) => {
  for (const [width, sideBySide] of [[1440, true], [768, true], [390, false]]) {
    await page.setViewportSize({ width, height: 900 });

    for (const [list, count] of [['#experiencia', 2], ['#formacao', 2], ['#certificacoes', 1]]) {
      await expect(page.locator(`${list} .entry`)).toHaveCount(count);
      for (const item of await page.locator(`${list} .entry`).all()) {
        const entry = await item.boundingBox();
        const title = await item.getByRole('heading', { level: 3 }).boundingBox();
        const period = await item.getByTestId('period').boundingBox();

        expect(period.x + period.width).toBeCloseTo(entry.x + entry.width, 0);
        await expect(item.getByTestId('period')).toHaveCSS('text-align', 'right');

        if (sideBySide) {
          expect(period.x).toBeGreaterThan(title.x + title.width);
          continue;
        }

        const place = await item.getByTestId('place').boundingBox();
        expect(place.y).toBeGreaterThanOrEqual(title.y + title.height);
        expect(period.y).toBeGreaterThanOrEqual(place.y + place.height);

        const deliveries = item.getByTestId('deliveries');
        if (await deliveries.count()) {
          expect((await deliveries.boundingBox()).y).toBeGreaterThanOrEqual(period.y + period.height);
        }
      }
    }
  }
});

const deliveries = [
  [
    'Participei do desenvolvimento de produtos SaaS.',
    'Implementei agentes de IA para processos internos, reduzindo tempo operacional e retrabalho.',
    'Refatorei componentes críticos, deixando o código mais legível, rápido e fácil de manter.',
    'Pesquisei e criei Skills (instruções reutilizáveis para assistentes de IA) para melhorar o uso de IA na programação da equipe.',
  ],
  [
    'Fiz a manutenção e o suporte de um sistema de monitoramento de BOP (Blowout Preventer), equipamento de segurança que evita vazamentos descontrolados em poços de petróleo.',
    'Desenvolvi um catálogo de componentes para as equipes de engenharia.',
    'Colaborei na adaptação da arquitetura, preparando-a para sistemas futuros.',
    'Auxiliei na instalação do sistema em empresas parceiras.',
  ],
];

test('cada entrega diz o que foi feito e explica os termos técnicos', async () => {
  for (const [index, texts] of deliveries.entries()) {
    await expect(items.nth(index).getByTestId('deliveries').getByRole('listitem')).toHaveText(texts);
  }
});

const stacks = [
  ['GitHub', 'Docker', 'AWS', 'React', 'JavaScript', 'Node.js', 'Python', 'Streamlit', 'Redis', 'Supabase', 'Claude Code', 'n8n'],
  ['GitHub', 'Docker', 'JavaScript', 'Vue.js', 'Python', 'Flask', 'PostgreSQL'],
];

test('mostra a stack de cada emprego, com um ícone por tecnologia', async () => {
  for (const [index, stack] of stacks.entries()) {
    const tags = items.nth(index).getByTestId('stack').getByRole('listitem');

    await expect(tags).toHaveText(stack);
    for (const tag of await tags.all()) {
      await expect(tag.locator('img')).toHaveCount(1);
    }
  }
});

// Quantas tags cabem por linha na Duranium (12) e na UFF (7).
for (const [width, rows] of [
  [320, [[2, 2, 2, 2, 2, 2], [2, 2, 2, 1]]],
  [375, [[3, 3, 3, 3], [3, 3, 1]]],
  [390, [[3, 3, 3, 3], [3, 3, 1]]],
  [768, [[3, 3, 3, 3], [3, 3, 1]]],
  [1440, [[6, 6], [7]]],
]) {
  test(`as linhas de tags têm a mesma quantidade, à esquerda, em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);

    for (const [index, expected] of rows.entries()) {
      const stack = items.nth(index).getByTestId('stack');
      const measure = () => stack.evaluate((list) => {
        const counts = {};
        for (const { offsetTop } of list.children) counts[offsetTop] = (counts[offsetTop] ?? 0) + 1;
        return Object.values(counts);
      });

      await expect.poll(measure).toEqual(expected);
      expect(await stack.evaluate((list) => list.scrollWidth - list.clientWidth)).toBeLessThanOrEqual(0);

      // Encostadas à esquerda, com o mesmo espaço entre uma e outra.
      const spaces = await stack.evaluate((list) => {
        const { left } = list.getBoundingClientRect();
        const boxes = [...list.children].map((tag) => tag.getBoundingClientRect());
        return boxes.map((box, i) => (box.top === boxes[i - 1]?.top
          ? Math.round(box.left - boxes[i - 1].right)
          : Math.round(box.left - left)));
      });
      expect(spaces).toEqual(expected.flatMap((count) => [0, ...Array(count - 1).fill(8)]));
    }
  });
}

test('as datas têm o mês por extenso', async ({ page }) => {
  await expect(page.locator('.entry').getByTestId('period')).toHaveText([
    'março de 2025 a abril de 2026',
    'maio de 2023 a março de 2025',
    'setembro de 2019 a julho de 2026',
    'agosto de 2015 a dezembro de 2018',
    'fevereiro de 2026',
  ]);
});

// Medidas do ponto (::after) e da linha (::before) de cada emprego, na página.
const railOf = (item) => item.evaluate((element) => {
  const { top, left } = element.getBoundingClientRect();
  const box = (pseudo) => {
    const style = getComputedStyle(element, pseudo);
    const [x, y, width, height] = [style.left, style.top, style.width, style.height].map(parseFloat);
    return { content: style.content, x: left + x - width / 2, y: top + y, width, height }; // translate: -50%
  };
  return { dot: box('::after'), line: box('::before') };
});

for (const width of [320, 390, 768, 1440]) {
  test(`em ${width}px cada emprego tem um ponto, ligado ao próximo por uma linha`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    const rails = [];

    for (const item of await items.all()) {
      const { dot, line } = await railOf(item);
      const title = await item.getByRole('heading', { level: 3 }).boundingBox();
      const lineHeight = await item.getByRole('heading', { level: 3 })
        .evaluate((element) => parseFloat(getComputedStyle(element).lineHeight));

      expect(dot.content).toBe('""');
      expect(line.content).toBe('""');
      // Alinhado à primeira linha do título, sem encostar no texto nem sair da tela.
      expect(Math.abs(dot.y + dot.height / 2 - (title.y + lineHeight / 2))).toBeLessThanOrEqual(1);
      expect(dot.x).toBeGreaterThanOrEqual(0);
      expect(dot.x + dot.width).toBeLessThan(title.x);
      // A linha passa pelo centro do ponto.
      expect(Math.abs(line.x + line.width / 2 - (dot.x + dot.width / 2))).toBeLessThanOrEqual(0.5);
      rails.push({ dot, line });
    }

    const [first, second] = rails;
    expect(first.line.y).toBeLessThanOrEqual(first.dot.y + first.dot.height);
    expect(first.line.y + first.line.height).toBeGreaterThanOrEqual(second.dot.y);
    expect(second.line.height).toBeGreaterThan(0);
  });
}

test('só Experiência tem os pontos da linha do tempo', async ({ page }) => {
  await expect(page.locator('.timeline')).toHaveCount(1);
  await expect(page.locator('#experiencia .timeline')).toHaveCount(1);
});

test('a linha some aos poucos só no último emprego', async () => {
  const lineOf = (item) => item.evaluate((element) => getComputedStyle(element, '::before').backgroundImage);

  expect(await lineOf(items.first())).toBe('none');
  expect(await lineOf(items.last())).toMatch(/^linear-gradient\(.*rgba\(\d+, \d+, \d+, 0\)\)$/);
});
