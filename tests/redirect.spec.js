import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// O redirecionamento é feito pela Vercel, a partir do vercel.json: aqui só dá
// para conferir a configuração. O efeito se confere com o site publicado.
const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8'));

test('o redirecionamento é permanente e só vale para o www', () => {
  expect(redirects).toHaveLength(1);
  expect(redirects[0]).toMatchObject({
    has: [{ type: 'host', value: 'www.gdsribeiro.com.br' }],
    permanent: true,
  });
});

// A Vercel transforma o source em uma expressão regular ancorada. Um source sem
// parâmetros `:nome` já é a própria expressão, e dá para aplicá-la aqui. A forma
// `/:path*` não serve: a expressão que ela gera não casa com a raiz.
test('o www redireciona a raiz e os outros caminhos, mantendo o caminho', () => {
  const [{ source, destination }] = redirects;
  const pattern = new RegExp(`^${source}$`);

  for (const path of ['/', '/projetos', '/a/b']) {
    expect(path.replace(pattern, destination)).toBe(`https://gdsribeiro.com.br${path}`);
  }
});
