// O `test` de todos os testes: o que a página baixa de fora vem das cópias
// gravadas em tests/cdn/, sem rede. Para regravar: npm run cdn:record.
import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';

export { expect };

const folder = new URL('./cdn/', import.meta.url);
const copies = JSON.parse(readFileSync(new URL('manifest.json', folder)));

// Todo endereço http que não seja o site local. Como expressão regular, o
// Playwright decide sozinho, sem consultar o teste a cada arquivo do site.
const external = /^https?:\/\/(?!localhost[:/])/;

export function assertCovered(missing) {
  if (missing.length === 0) return;
  throw new Error(`Pedido externo sem cópia (rode npm run cdn:record):\n${missing.join('\n')}`);
}

// route.continue() vai direto para a rede, pulando as cópias. Nas rotas dos
// testes, ele passa a fazer o mesmo que fallback(): seguir até a cópia.
function keepContinueOnCopies(target) {
  const route = target.route.bind(target);
  target.route = (url, handler, options) => route(url, (intercepted, request) => {
    intercepted.continue = (overrides) => intercepted.fallback(overrides);
    return handler(intercepted, request);
  }, options);
}

export const test = base.extend({
  // Endereços pedidos sem cópia. Se sobrar algum, o teste falha no fim.
  missingCopies: async ({}, use) => {
    await use([]);
  },

  context: async ({ context, missingCopies }, use) => {
    // As rotas do teste, registradas depois, têm prioridade sobre esta.
    await context.route(external, async (route) => {
      const url = route.request().url();
      const copy = copies[url];
      if (!copy) {
        missingCopies.push(url);
        return route.abort();
      }
      return route.fulfill({
        body: readFileSync(new URL(copy.file, folder)),
        headers: { ...copy.headers, 'x-cdn-copy': '1' },
      });
    });
    keepContinueOnCopies(context);

    await use(context);

    assertCovered([...new Set(missingCopies)]);
  },

  page: async ({ page }, use) => {
    keepContinueOnCopies(page);
    await use(page);
  },
});
