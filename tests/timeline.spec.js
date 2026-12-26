import { expect, test } from '@playwright/test';

// Do mais recente para o mais antigo, pela data de início.
const titles = [
  'Estágio em Engenharia de Software',
  'Organização do OstraTech',
  'Programador Júnior em PD&I',
  'Edição de vídeo na Semana de Computação',
];

let items;

test.beforeEach(async ({ page }) => {
  await page.goto('/#experiencia');
  items = page.getByRole('list', { name: 'Linha do tempo' }).locator(':scope > li');
});

test('mostra as experiências em ordem, sem classificação nem o KM2S', async () => {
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

test('cada experiência é um card estreito, com o período à direita do título', async ({ page }) => {
  const section = await page.locator('#experiencia').boundingBox();

  for (let index = 0; index < titles.length; index++) {
    const item = items.nth(index);
    await expect(item).toHaveClass(/\bcard\b/);

    const card = await item.boundingBox();
    const title = await item.getByRole('heading', { level: 3 }).boundingBox();
    const period = await item.getByTestId('period').boundingBox();

    expect(card.width).toBeLessThan(section.width * 0.75);
    expect(period.x).toBeGreaterThan(title.x + title.width);
    expect(period.y).toBeLessThan(title.y + title.height);
    expect(card.x + card.width - (period.x + period.width)).toBeLessThan(24);
  }
});

test('o OstraTech tem os links do Instagram e do YouTube', async () => {
  const event = items.filter({ hasText: 'OstraTech' });

  await expect(event.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
    'href',
    'https://www.instagram.com/ostratech_meetup/',
  );
  await expect(event.getByRole('link', { name: 'YouTube' })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=2sPeZLLYi1c',
  );
});

test('mostra a stack de um emprego', async () => {
  await expect(items.filter({ hasText: 'PD&I' }).getByTestId('stack')).toContainText('Vue.js');
});

test('a edição de vídeo lista os cinco vídeos editados', async () => {
  const links = items.filter({ hasText: 'Edição de vídeo' }).getByRole('link');

  await expect(links).toHaveCount(5);
  await expect(links.first()).toHaveAttribute('href', 'https://www.youtube.com/watch?v=cQRcmdSzAig');
});
