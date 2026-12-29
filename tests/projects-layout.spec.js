import { expect, test } from '@playwright/test';

const cardBoxes = (page) => page.locator('#projetos .card').evaluateAll((cards) => cards.map((card) => {
  const { left, top, width, height } = card.getBoundingClientRect();
  return { left: Math.round(left), top: Math.round(top), width: Math.round(width), height: Math.round(height) };
}));

for (const [width, columns] of [[1440, 3], [1024, 2], [700, 2], [390, 1]]) {
  test(`Projetos tem ${columns} coluna(s) em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    // Em uma coluna, parte dos cards só aparece com o botão.
    if (columns === 1) await page.locator('#projetos .toggle').click();
    const boxes = await cardBoxes(page);

    expect(boxes).toHaveLength(13);
    expect(new Set(boxes.map(({ left }) => left)).size).toBe(columns);
    expect(new Set(boxes.map((box) => box.width)).size).toBe(1);

    // Cards da mesma linha têm a mesma altura; cada linha segue o seu conteúdo.
    const rows = Map.groupBy(boxes, ({ top }) => top);
    for (const row of rows.values()) expect(new Set(row.map((box) => box.height)).size).toBe(1);
    expect(new Set(boxes.map((box) => box.height)).size).toBeGreaterThan(1);
  });
}

test('cada card segue a ordem data, nome, descrição, links com stack e disciplina', async ({ page }) => {
  await page.goto('/');

  for (const card of await page.locator('#projetos .card').all()) {
    const order = await card.evaluate((element) => [...element.children].map((child) => {
      if (child.dataset.testid) return child.dataset.testid;
      return child.className === 'repo' ? 'repo' : child.localName;
    }).join(' '));

    expect(order).toMatch(/^period h3 p( repo)+( course)?$/);
    for (const repo of await card.locator('.repo').all()) {
      await expect(repo.getByRole('link')).toHaveCount(1);
      // O KM2S só tem o link do site, sem tag.
      if (await repo.getByRole('link', { name: 'Site', exact: true }).count()) continue;
      await expect(repo.locator('.tag').first()).toBeVisible();
    }
  }
});
