import { expect, test } from '@playwright/test';

const siteUrl = 'https://gdsribeiro.com.br/';
const imageUrl = `${siteUrl}og-image.png`;
const title = 'Gabriel Ribeiro | Portfólio';
// Texto aprovado para a busca e para a prévia do link.
const description = 'Portfólio de Gabriel Ribeiro, profissional formado em Ciência da Computação (UFF). '
  + 'Experiência e projetos com React, Vue.js, Node.js, Python e IA.';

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

const tags = {
  'name="description"': description,
  'property="og:type"': 'website',
  'property="og:locale"': 'pt_BR',
  'property="og:site_name"': 'Gabriel Ribeiro',
  'property="og:url"': siteUrl,
  'property="og:title"': title,
  'property="og:description"': description,
  'property="og:image"': imageUrl,
  'property="og:image:type"': 'image/png',
  'property="og:image:width"': '1200',
  'property="og:image:height"': '630',
  'property="og:image:alt"': 'Gabriel Ribeiro, Desenvolvedor Fullstack',
  'name="twitter:card"': 'summary_large_image',
  'name="twitter:title"': title,
  'name="twitter:description"': description,
  'name="twitter:image"': imageUrl,
};

test.describe('sem JavaScript, como leem os robôs de prévia', () => {
  test.use({ javaScriptEnabled: false });

  test('o head tem a descrição, o Open Graph e o Twitter Card', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(title);
    for (const [attribute, content] of Object.entries(tags)) {
      await expect(page.locator(`head meta[${attribute}]`), attribute).toHaveAttribute('content', content);
    }
  });
});

test('a imagem de compartilhamento é um PNG leve de 1200x630', async ({ request }) => {
  const response = await request.get(new URL(imageUrl).pathname);

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('image/png');
  // Largura e altura ficam no cabeçalho do PNG, a partir do byte 16.
  const body = await response.body();
  expect([body.readUInt32BE(16), body.readUInt32BE(20)]).toEqual([1200, 630]);
  // Acima disso o WhatsApp pode deixar a prévia sem imagem.
  expect(body.length).toBeLessThan(300 * 1024);
});

test('os dados estruturados descrevem a pessoa, sem dados de contato pessoal', async ({ page }) => {
  await page.goto('/');

  const data = JSON.parse(await page.locator('head script[type="application/ld+json"]').textContent());

  expect(data).toEqual({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Gabriel Ribeiro',
    jobTitle: 'Desenvolvedor Fullstack',
    url: siteUrl,
    sameAs: [
      'https://github.com/gdsribeiro',
      'https://www.linkedin.com/in/gdsribeiro',
      'https://www.instagram.com/gdsribeiro.dev/',
      'https://www.hackerrank.com/profile/gdsribeiro',
      'https://claude.ai/u/gdsribeiro',
    ],
  });
  // Os perfis são os mesmos que a página já mostra, e o cargo é o do topo.
  for (const profile of data.sameAs) {
    await expect(page.getByRole('banner').locator(`a[href="${profile}"]`)).toBeVisible();
  }
  await expect(page.getByRole('banner')).toContainText(data.jobTitle);
});

test('o texto do Início apresenta o profissional', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('region', { name: 'Início', exact: true }))
    .toContainText('Profissional formado em Ciência da Computação (UFF)');
});
