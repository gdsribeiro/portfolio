import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// Na ordem da página: Experiência, Destaques e Projetos.
const stacks = [
  ['GitHub', 'Docker', 'AWS', 'React', 'JavaScript', 'Node.js', 'Python', 'Streamlit', 'Redis', 'Supabase', 'Claude Code', 'n8n'],
  ['GitHub', 'Docker', 'JavaScript', 'Vue.js', 'Python', 'Flask', 'PostgreSQL'],
  ['JavaScript'], ['JavaScript', 'React', 'SCSS', 'Claude Code'], ['Rust'], ['C'], ['JavaScript', 'MQTT'], ['JavaScript'],
  ['JavaScript'], ['Python'], ['Python'], ['Java'], ['Haskell'], ['Python'], ['C'], ['C'], ['Java'],
];

const reactCdn = 'https://esm.sh/**';
const lists = (page) => page.locator('[data-stack]');

// O que se vê de cada tag, sem depender da ordem dos atributos.
const describeTags = (page) => lists(page).evaluateAll((elements) => elements.map((list) => ({
  label: list.getAttribute('aria-label'),
  tags: [...list.children].map((tag) => ({
    text: tag.textContent,
    className: tag.className,
    icon: [...(tag.querySelector('img')?.attributes ?? [])].map(({ name, value }) => `${name}=${value}`).sort(),
  })),
})));

const sizes = (page) => page.locator('.tag, .section').evaluateAll((elements) => elements.map((element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y: y + window.scrollY, width, height };
}));

// Segura o React para medir a reserva; release() deixa ele chegar.
async function holdReact(page) {
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await page.route(reactCdn, async (route) => {
    await held;
    await route.continue();
  });
  return release;
}

async function expectStacks(page) {
  await expect(lists(page)).toHaveCount(stacks.length);
  for (const [index, stack] of stacks.entries()) {
    await expect(lists(page).nth(index).getByRole('listitem')).toHaveText(stack);
  }
}

test('nenhuma tag de stack é escrita à mão no HTML', () => {
  const html = readFileSync('src/index.html', 'utf8');

  expect(html).not.toContain('class="tag ');
  expect(html.match(/data-stack="/g)).toHaveLength(stacks.length);
});

for (const width of [390, 1440]) {
  test(`o React monta as tags sem mudar o conteúdo nem a página em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    const release = await holdReact(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    // Em uma coluna, parte dos cards só aparece com o botão.
    if (width === 390) await page.locator('#projetos .toggle').click();
    await page.evaluate(() => document.fonts.ready);
    const fallback = await describeTags(page);
    const before = await sizes(page);
    const reserved = await lists(page).locator(':scope > li').elementHandles();

    release();
    // O React troca os elementos da reserva pelos dele.
    for (const tag of reserved) {
      await expect.poll(() => tag.evaluate((element) => element.isConnected)).toBe(false);
    }

    await expectStacks(page);
    expect(await describeTags(page)).toEqual(fallback);
    expect(await sizes(page)).toEqual(before);
    expect(errors).toEqual([]);
  });
}

test('sem o CDN do React, as tags continuam visíveis', async ({ page }) => {
  await page.route(reactCdn, (route) => route.abort());
  const failed = page.waitForEvent('requestfailed', (request) => request.url().startsWith('https://esm.sh/'));
  await page.goto('/');
  await failed;

  await expectStacks(page);
  await expect(page.locator('#experiencia .tag').first()).toBeVisible();
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('as tags continuam visíveis, com ícone', async ({ page }) => {
    await page.goto('/');

    await expectStacks(page);
    await expect(page.locator('#experiencia .tag').first()).toBeVisible();
    await expect(page.locator('.tag img')).toHaveCount(37);
  });
});
