import { expect, test } from '@playwright/test';

const icons = [
  ['link[rel="icon"][type="image/svg+xml"]', '/favicon.svg', 'image/svg+xml'],
  ['link[rel="icon"][sizes="32x32"]', '/favicon-32.png', 'image/png', 32],
  ['link[rel="apple-touch-icon"]', '/apple-touch-icon.png', 'image/png', 180],
];

for (const [selector, path, type, size] of icons) {
  test(`o ícone ${path} está no head e é entregue pelo servidor`, async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator(selector)).toHaveAttribute('href', path);

    const response = await request.get(path);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain(type);

    // Largura e altura ficam no cabeçalho do PNG, a partir do byte 16.
    if (size) {
      const body = await response.body();
      expect([body.readUInt32BE(16), body.readUInt32BE(20)]).toEqual([size, size]);
    }
  });
}
