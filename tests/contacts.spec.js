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

test('os ícones vêm do Bootstrap Icons, sem SVG escrito na página', async ({ page }) => {
  await page.goto('/');

  for (const role of ['banner', 'contentinfo']) {
    for (const [name, icon] of [['GitHub', 'github'], ['LinkedIn', 'linkedin'], ['E-mail', 'envelope']]) {
      const element = page.getByRole(role).getByRole('link', { name, exact: true }).locator(`i.bi-${icon}`);
      await expect(element).toHaveAttribute('aria-hidden', 'true');
      // A largura vem da fonte dos ícones, que pode ainda estar chegando.
      await expect.poll(async () => (await element.boundingBox()).width).toBeGreaterThan(10);
    }
  }
  await expect(page.locator('svg')).toHaveCount(0);
  await expect.poll(() => page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].some((font) => font.family.includes('bootstrap-icons') && font.status === 'loaded');
  })).toBe(true);
});
