import { expect, test } from '@playwright/test';

test('a fonte do texto vem do Google Fonts, sem arquivo no site', async ({ page }) => {
  const fonts = [];
  page.on('request', (request) => {
    // A fonte dos ícones (Bootstrap Icons) vem do CDN, junto com o Bootstrap.
    if (request.resourceType() === 'font' && !request.url().includes('bootstrap-icons')) {
      fonts.push(new URL(request.url()).host);
    }
  });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  await expect.poll(() => fonts).not.toHaveLength(0);
  expect(new Set(fonts)).toEqual(new Set(['fonts.gstatic.com']));
  await expect(page.locator('link[href^="https://fonts.googleapis.com/css2?family=Familjen+Grotesk"]')).toHaveCount(1);
});

test('o link direto continua no lugar quando a fonte chega depois', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 });
  await page.route('https://fonts.gstatic.com/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await route.continue();
  });
  await page.goto('/#projetos');
  await page.waitForFunction(() => [...document.fonts].some((font) => font.status === 'loaded'));

  await expect.poll(async () => {
    const menu = await page.getByRole('navigation').boundingBox();
    const section = await page.locator('#projetos').boundingBox();
    return Math.abs(section.y - menu.y - menu.height);
  }).toBeLessThan(2);
});
