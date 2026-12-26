import { expect, test } from '@playwright/test';

for (const [name, count] of [['Destaques', 5], ['Projetos', 12]]) {
  test(`todos os cards de ${name} têm o formato dos de Experiência`, async ({ page }) => {
    await page.goto('/');
    const panel = page.getByRole('region', { name, exact: true });
    const cards = panel.locator('.card');
    await expect(cards).toHaveCount(count);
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
}
