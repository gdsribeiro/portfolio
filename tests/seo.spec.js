import { expect, test } from '@playwright/test';

const siteUrl = 'https://gdsribeiro.com.br/';

test('o head indica o endereço principal', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', siteUrl);
});

test('o robots.txt libera o site e aponta o sitemap', async ({ request }) => {
  const response = await request.get('/robots.txt');

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/plain');
  const lines = (await response.text()).trim().split(/\r?\n/);
  expect(lines).toEqual(['User-agent: *', 'Allow: /', '', `Sitemap: ${siteUrl}sitemap.xml`]);
});

test('o sitemap.xml lista o endereço principal', async ({ page, request }) => {
  const response = await request.get('/sitemap.xml');

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('xml');

  // O navegador lê o XML: um arquivo malformado não passa.
  await page.goto('/');
  const locations = await page.evaluate((xml) => {
    const document = new DOMParser().parseFromString(xml, 'application/xml');
    return [...document.querySelectorAll('urlset > url > loc')].map((loc) => loc.textContent);
  }, await response.text());
  expect(locations).toEqual([siteUrl]);
});
