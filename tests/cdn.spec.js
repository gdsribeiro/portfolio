import { visitSite } from '../scripts/site.js';
import { iconUrl } from '../src/data/tags.js';
import { assertCovered, expect, test } from './fixtures.js';

const bootstrap = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css';
const bootstrapResponse = (page) => page.waitForResponse(bootstrap);

test('o que vem de fora é servido das cópias gravadas', async ({ page }) => {
  const response = bootstrapResponse(page);
  await page.goto('/');

  expect((await response).headers()['x-cdn-copy']).toBe('1');
});

test('quando o teste deixa o pedido seguir, ele chega à cópia', async ({ page }) => {
  await page.route(bootstrap, (route) => route.continue());
  const response = bootstrapResponse(page);
  await page.goto('/');

  expect((await response).headers()['x-cdn-copy']).toBe('1');
});

test('um pedido externo sem cópia é barrado e anotado', async ({ page, missingCopies }) => {
  const unknown = 'https://cdn.jsdelivr.net/npm/sem-copia@1.0.0/index.js';
  await page.goto('/');
  const failed = page.waitForEvent('requestfailed', (request) => request.url() === unknown);
  await page.evaluate((src) => document.head.append(Object.assign(document.createElement('script'), { src })), unknown);
  await failed;

  expect(missingCopies).toEqual([unknown]);
  // Esvazia a lista para este teste não falhar no fim.
  missingCopies.length = 0;
});

test('a falha mostra os endereços sem cópia', () => {
  expect(() => assertCovered([])).not.toThrow();
  expect(() => assertCovered(['https://exemplo.invalid/a.css'])).toThrow('https://exemplo.invalid/a.css');
});

// A mesma visita da gravação e da verificação com a rede real (scripts/).
test('as cópias cobrem tudo que o site baixa', async ({ page }) => {
  expect(await visitSite(page, '/')).toEqual([]);
});

test('a verificação acusa um ícone com o nome errado', async ({ page }) => {
  const wrong = iconUrl('pyhton');
  await page.route(wrong, (route) => route.fulfill({ status: 404 }));

  expect(await visitSite(page, '/', { images: [wrong] })).toEqual([`404 ${wrong}`]);
});
