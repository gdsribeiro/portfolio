import { expect, test } from '@playwright/test';

// Com JavaScript e as fontes do Google: a altura do texto muda enquanto a
// rolagem até a seção acontece.
for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test.describe(`em ${viewport.width}px`, () => {
    test.use({ viewport });

    for (const id of ['formacao', 'destaques', 'projetos', 'certificacoes']) {
      test(`o link direto para #${id} continua na seção depois de tudo carregar`, async ({ page }) => {
        await page.goto(`/#${id}`);
        await page.waitForLoadState('networkidle');
        // Só vale a posição final: a rolagem pode passar pela seção e seguir adiante.
        await page.waitForTimeout(1000);

        const offset = () => page.locator(`#${id}`).evaluate((section) => {
          const menu = document.querySelector('.site-nav');
          return Math.abs(section.getBoundingClientRect().top - menu.getBoundingClientRect().bottom);
        });
        await expect.poll(offset).toBeLessThanOrEqual(2);
      });
    }
  });
}
