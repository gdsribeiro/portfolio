import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('o build usa caminhos a partir da raiz do domínio', () => {
  const html = readFileSync('dist/index.html', 'utf8');

  expect(html).toContain('"/assets/');
  expect(html).not.toContain('./assets/');
});
