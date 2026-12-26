import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://api.github.com/**', (route) =>
    route.fulfill({
      json: [
        {
          name: 'dadojs',
          description: 'Dados em React.',
          language: 'JavaScript',
          pushed_at: '2023-10-30T12:00:00Z',
          html_url: 'https://github.com/gdsribeiro/dadojs',
        },
      ],
    }),
  );
  await page.goto('/#projetos');
});

test('separa a aba Projetos em Destaques e Outros', async ({ page }) => {
  const panel = page.getByRole('region', { name: 'Projetos' });
  const highlights = panel.getByRole('region', { name: 'Destaques' });
  const others = panel.getByRole('region', { name: 'Outros' });

  await expect(panel.getByRole('heading', { level: 3 })).toHaveText(['Destaques', 'Outros']);
  await expect(highlights.getByRole('heading', { level: 4 })).toHaveText([
    'Keep My Secrets Secret (KM2S)',
    'Bilros e Algoritmos',
  ]);
  await expect(others.getByRole('heading', { level: 4 })).toHaveText(['dadojs']);
});

test('todos os cards de Projetos têm o formato dos de Experiência', async ({ page }) => {
  const panel = page.getByRole('region', { name: 'Projetos', exact: true });
  const cards = panel.locator('.card');
  await expect(cards).toHaveCount(3);
  const section = await panel.boundingBox();

  for (const card of await cards.all()) {
    const box = await card.boundingBox();
    const title = await card.getByRole('heading', { level: 4 }).boundingBox();
    const period = await card.getByTestId('period').boundingBox();

    expect(box.width).toBeLessThan(section.width * 0.75);
    expect(period.x).toBeGreaterThan(title.x + title.width);
    expect(period.y).toBeLessThan(title.y + title.height);
    expect(box.x + box.width - (period.x + period.width)).toBeLessThan(24);
  }
});
