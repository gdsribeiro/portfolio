import { expect, test } from '@playwright/test';

const contacts = {
  GitHub: 'https://github.com/gdsribeiro',
  LinkedIn: 'https://www.linkedin.com/in/gdsribeiro',
  'E-mail': 'mailto:gdsribeiro.dev@gmail.com',
};

test('o footer fica no fim da tela mesmo com pouco conteúdo', async ({ page }) => {
  // Tela mais alta que o conteúdo, para a página não ter rolagem.
  await page.setViewportSize({ width: 1280, height: 10000 });
  await page.goto('/');

  const box = await page.getByRole('contentinfo').boundingBox();

  expect(box.y + box.height).toBeCloseTo(page.viewportSize().height, 0);
});

for (const [area, role] of [['header', 'banner'], ['footer', 'contentinfo']]) {
  test(`o ${area} tem os links de contato`, async ({ page }) => {
    await page.goto('/');

    for (const [name, href] of Object.entries(contacts)) {
      await expect(page.getByRole(role).getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
    }
  });
}
