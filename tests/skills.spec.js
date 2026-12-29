import { expect, test } from '@playwright/test';

const names = [
  'JavaScript', 'TypeScript', 'Python', 'Rust', 'React', 'Vue.js', 'CSS', 'SCSS',
  'Streamlit', 'Node.js', 'Express', 'FastAPI', 'Flask', 'Claude Code', 'N8N',
  'PostgreSQL', 'Redis', 'Supabase', 'AWS', 'Docker', 'Git', 'GitHub',
];

const reactCdn = 'https://esm.sh/**';
const region = (page) => page.getByRole('region', { name: 'Habilidades' });
const technologies = (page) => region(page).getByRole('list', { name: 'Tecnologias' });
// O carrossel só é montado quando a faixa chega perto da tela.
const scrollToCarousel = (page) => page.locator('.marquee').scrollIntoViewIfNeeded();

test.describe('com o carrossel montado', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await scrollToCarousel(page);
    await expect(page.locator('.marquee img')).toHaveCount(names.length * 2);
  });

  test('mostra as tecnologias com ícone em uma faixa única', async ({ page }) => {
    const list = technologies(page);

    await expect(list.getByRole('listitem')).toHaveCount(names.length);
    for (const [index, name] of names.entries()) {
      await expect(list.getByRole('img').nth(index)).toHaveAccessibleName(name);
    }
    await expect(list.getByRole('img', { name: 'TypeScript' })).toHaveAttribute('width', '48');
    await expect(list).toHaveText('');
    await expect(region(page).getByRole('term')).toHaveCount(0);
    for (const icon of await list.locator('img').all()) {
      await expect(icon).toHaveJSProperty('complete', true);
      expect(await icon.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
    }
  });

  test('repete a lista para o loop, sem repetir para leitores de tela', async ({ page }) => {
    const copy = page.locator('.marquee ul[aria-hidden="true"]');

    await expect(copy.locator('img')).toHaveCount(names.length);
    await expect(region(page).getByRole('list')).toHaveCount(1);
    await expect(region(page).getByRole('img')).toHaveCount(names.length);
  });

  test('a faixa não tem título visível', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Habilidades' })).toHaveClass(/visually-hidden/);
  });

  test('a faixa se move sozinha e não para com o mouse em cima', async ({ page }) => {
    const track = page.locator('.marquee-track');

    await expect(track).toHaveCSS('animation-name', 'marquee');
    await expect(track).toHaveCSS('animation-duration', '80s');
    await expect(track).toHaveCSS('animation-play-state', 'running');
    await page.locator('.marquee').hover();
    await expect(track).toHaveCSS('animation-play-state', 'running');
  });

  test('a faixa fica parada e sem repetição para quem reduz movimentos', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await expect(page.locator('.marquee-track')).toHaveCSS('animation-name', 'none');
    await expect(page.locator('.marquee ul[aria-hidden]')).toBeHidden();
  });
});

for (const width of [390, 1440]) {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    test(`reserva a altura da faixa em ${width}px (${reducedMotion})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ reducedMotion });

      let release;
      const held = new Promise((resolve) => { release = resolve; });
      await page.route(reactCdn, async (route) => {
        await held;
        await route.continue();
      });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const before = (await region(page).boundingBox()).height;

      await scrollToCarousel(page);
      release();
      await expect(technologies(page).getByRole('img')).toHaveCount(names.length);
      expect((await region(page).boundingBox()).height).toBe(before);
    });
  }
}

test('o resto da página funciona sem o CDN do React', async ({ page }) => {
  await page.route(reactCdn, (route) => route.abort());
  await page.goto('/');
  const failed = page.waitForEvent('requestfailed', (request) => request.url().startsWith('https://esm.sh/'));
  await scrollToCarousel(page);
  await failed;

  const menuLink = page.getByRole('navigation').getByRole('link', { name: 'Projetos' });
  await menuLink.click();
  await expect(menuLink).toHaveAttribute('aria-current', 'location');

  await page.locator('.photo').first().click();
  await expect(page.locator('.viewer')).toBeVisible();
  await page.locator('.viewer-close').click();

  const toggle = page.locator('#destaques .toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('mostra os nomes das tecnologias em texto', async ({ page }) => {
    await page.goto('/');

    // A busca por texto do Playwright ignora <noscript>: o elemento é procurado direto.
    const text = region(page).locator('noscript p');
    await expect(text).toBeVisible();
    await expect(text).toHaveText(names.join(', '));
  });
});
