import { expect, test } from '@playwright/test';

test('todos os cards de Projetos têm o formato dos de Experiência', async ({ page }) => {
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
  const panel = page.getByRole('region', { name: 'Projetos' });
  const cards = panel.locator('.card');
  await expect(cards).toHaveCount(3);
  const section = await panel.boundingBox();

  for (const card of await cards.all()) {
    const box = await card.boundingBox();
    const title = await card.getByRole('heading', { level: 3 }).boundingBox();
    const period = await card.getByTestId('period').boundingBox();

    expect(box.width).toBeLessThan(section.width * 0.75);
    expect(period.x).toBeGreaterThan(title.x + title.width);
    expect(period.y).toBeLessThan(title.y + title.height);
    expect(box.x + box.width - (period.x + period.width)).toBeLessThan(24);
  }
});
