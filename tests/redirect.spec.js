import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// O redirecionamento é feito pela Vercel, a partir do vercel.json: aqui só dá
// para conferir a configuração. O efeito se confere com o site publicado.
test('o www redireciona de forma permanente para o endereço principal, mantendo o caminho', () => {
  const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8'));

  expect(redirects).toEqual([{
    source: '/:path*',
    has: [{ type: 'host', value: 'www.gdsribeiro.com.br' }],
    destination: 'https://gdsribeiro.com.br/:path*',
    permanent: true,
  }]);
});
