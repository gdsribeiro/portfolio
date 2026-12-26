import { expect, test } from '@playwright/test';

// Do mais recente para o mais antigo, pela data de início.
const entries = [
  ['Projeto', 'Keep My Secrets Secret (KM2S)'],
  ['Emprego', 'Estágio em Engenharia de Software'],
  ['Evento', 'Organização do OstraTech'],
  ['Emprego', 'Programador Júnior em PD&I'],
];

let items;

test.beforeEach(async ({ page }) => {
  await page.goto('/#experiencia');
  items = page.getByRole('list', { name: 'Linha do tempo' }).locator(':scope > li');
});

test('mostra os itens em ordem, identificados por tipo', async () => {
  await expect(items).toHaveCount(entries.length);

  for (const [index, [type, title]] of entries.entries()) {
    const item = items.nth(index);
    await expect(item.getByRole('heading', { level: 3 })).toHaveText(title);
    await expect(item.getByTestId('type')).toHaveText(type);
  }
});

test('todo item tem período e entregas', async () => {
  for (let index = 0; index < entries.length; index++) {
    await expect(items.nth(index).getByTestId('period')).toHaveText(/20\d\d/);
    await expect(items.nth(index).getByTestId('deliveries').getByRole('listitem').first()).toBeVisible();
  }
});

test('cada experiência é um card, com o período à direita do título', async () => {
  for (let index = 0; index < entries.length; index++) {
    const item = items.nth(index);
    await expect(item).toHaveClass(/\bcard\b/);

    const card = await item.boundingBox();
    const title = await item.getByRole('heading', { level: 3 }).boundingBox();
    const period = await item.getByTestId('period').boundingBox();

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

test('mostra a stack de um emprego e os links de um projeto', async () => {
  await expect(items.filter({ hasText: 'PD&I' }).getByTestId('stack')).toContainText('Vue.js');
  await expect(items.filter({ hasText: 'KM2S' }).getByRole('link', { name: 'Site' })).toHaveAttribute(
    'href',
    'https://km2s.gdsribeiro.com.br',
  );
});
