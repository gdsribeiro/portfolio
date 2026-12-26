import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// O GitHub Pages serve o site em /portfolio/, então os caminhos do build precisam ser relativos.
test('o site publicado funciona dentro de uma subpasta', () => {
  const html = readFileSync('dist/index.html', 'utf8');

  expect(html).toContain('./assets/');
  expect(html).not.toMatch(/(src|href)="\/(?!\/)/);
});
