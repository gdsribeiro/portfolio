import { expect, test } from '@playwright/test';

const names = ['Início', 'Experiência', 'Destaques', 'Projetos', 'Formação', 'Certificações'];
const opener = (page) => page.getByRole('button', { name: 'Abrir menu' });
const panel = (page) => page.getByRole('navigation', { name: 'Seções' });

const open = async (page) => {
  // Clique pela posição: o click() do Playwright rola a página antes de clicar
  // em um botão da faixa fixa, e isso muda a seção atual.
  await expect(opener(page)).toBeInViewport({ ratio: 1 });
  const { x, y, width, height } = await opener(page).boundingBox();
  await page.mouse.click(x + width / 2, y + height / 2);
  await expect(panel(page)).toBeVisible();
  // Espera o painel terminar de entrar.
  await panel(page).evaluate((nav) => Promise.all(nav.getAnimations().map((animation) => animation.finished)));
};

test.describe('no celular', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('o botão abre o painel com todas as seções', async ({ page }) => {
    await expect(panel(page)).toBeHidden();
    await expect(opener(page)).toHaveAttribute('aria-expanded', 'false');

    await open(page);
    await expect(opener(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(panel(page).getByRole('link')).toHaveText(names);
    for (const link of await panel(page).getByRole('link').all()) await expect(link).toBeInViewport({ ratio: 1 });
  });

  test('os botões e os links têm pelo menos 44px de área de toque', async ({ page }) => {
    const sizes = [await opener(page).boundingBox()];
    await open(page);
    for (const target of await panel(page).locator('a, button').all()) sizes.push(await target.boundingBox());

    expect(sizes).toHaveLength(8);
    for (const { width, height } of sizes) {
      expect(width).toBeGreaterThanOrEqual(44);
      expect(height).toBeGreaterThanOrEqual(44);
    }
  });

  test('o painel fica encostado à direita e cobre só parte da tela', async ({ page }) => {
    await open(page);
    const box = await panel(page).boundingBox();

    expect(box.x + box.width).toBeCloseTo(390, 0);
    expect(box.y).toBe(0);
    expect(box.height).toBe(844);
    expect(box.x).toBeGreaterThanOrEqual(60);
  });

  test('o botão continua na tela depois da rolagem, à direita', async ({ page }) => {
    await page.evaluate(() => window.scrollTo({ top: 2500, behavior: 'instant' }));
    await expect(opener(page)).toBeInViewport({ ratio: 1 });
    const box = await opener(page).boundingBox();

    expect(box.x + box.width).toBeGreaterThan(360);
  });

  test('fecha no botão de fechar, e o foco volta para o ☰', async ({ page }) => {
    await open(page);
    await panel(page).getByRole('button', { name: 'Fechar menu' }).click();

    await expect(panel(page)).toBeHidden();
    await expect(opener(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(opener(page)).toBeFocused();
  });

  test('abre, percorre e fecha pelo teclado', async ({ page }) => {
    await opener(page).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page)).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(panel(page).getByRole('button', { name: 'Fechar menu' })).toBeFocused();
    for (const name of names) {
      await page.keyboard.press('Tab');
      await expect(panel(page).getByRole('link', { name })).toBeFocused();
    }

    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await expect(opener(page)).toBeFocused();
  });

  test('fecha quando o foco do teclado sai do painel', async ({ page }) => {
    await open(page);
    await panel(page).getByRole('link', { name: 'Certificações' }).focus();
    await page.keyboard.press('Tab');

    await expect(panel(page)).toBeHidden();
  });

  test('o toque fora fecha o painel e não aciona o que está embaixo', async ({ page }) => {
    const email = await page.getByRole('banner').getByRole('link').first().boundingBox();
    await page.evaluate(() => {
      window.clicked = [];
      document.addEventListener('click', ({ target }) => window.clicked.push(target.closest('a')?.href ?? null));
    });
    await open(page);
    const box = await panel(page).boundingBox();
    const x = Math.min(email.x + 5, box.x - 5);
    await page.mouse.click(x, email.y + email.height / 2);

    await expect(panel(page)).toBeHidden();
    expect((await page.evaluate(() => window.clicked)).filter(Boolean)).toEqual([]);
  });

  test('a página não rola por trás do painel aberto', async ({ page }) => {
    await open(page);
    await page.mouse.move(20, 600);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(300);

    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  for (const [name, id] of [['Projetos', 'projetos'], ['Certificações', 'certificacoes']]) {
    test(`escolher ${name} fecha o painel e para no começo da seção`, async ({ page }) => {
      await page.waitForLoadState('networkidle');
      await open(page);
      await panel(page).getByRole('link', { name }).click();

      await expect(panel(page)).toBeHidden();
      await expect.poll(() => page.locator(`#${id}`).evaluate((section) => {
        const menu = document.querySelector('.site-nav');
        return Math.abs(section.getBoundingClientRect().top - menu.getBoundingClientRect().bottom);
      })).toBeLessThanOrEqual(2);

      await open(page);
      await expect(panel(page).locator('[aria-current="location"]')).toHaveText([name]);
    });
  }

  test('a seção atual fica destacada no painel', async ({ page }) => {
    await page.evaluate(() => document.getElementById('formacao').scrollIntoView({ behavior: 'instant' }));
    await open(page);

    const current = panel(page).locator('[aria-current="location"]');
    await expect(current).toHaveText(['Formação']);
    await expect(current).toHaveCSS('border-left-color', 'rgb(45, 255, 158)');
  });

  test('alargar a tela com o painel aberto volta ao menu normal', async ({ page }) => {
    await open(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await expect(opener(page)).toBeHidden();
    await expect(panel(page)).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).not.toBe('hidden');
    expect((await panel(page).boundingBox()).height).toBe(48);
  });
});

for (const [width, collapsed] of [[320, true], [768, true], [769, false], [1440, false]]) {
  test(`em ${width}px aparece ${collapsed ? 'só o botão' : 'só o menu'}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    await expect(opener(page)).toBeVisible({ visible: collapsed });
    await expect(panel(page)).toBeVisible({ visible: !collapsed });
    await expect(page.getByRole('button', { name: 'Fechar menu' })).toBeHidden();
  });
}

for (const width of [320, 360, 390, 430, 575, 576, 768]) {
  test(`em ${width}px o ☰ fica no canto do header, maior e separado dos ícones de contato`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const icons = page.getByRole('banner').locator('.contacts a i').filter({ visible: true });
    const contact = await icons.last().boundingBox();
    const icon = await opener(page).locator('i').boundingBox();
    // Os traços do ☰ deixam 2/16 da largura livres de cada lado do desenho.
    const strokes = { left: icon.x + icon.width * (2 / 16), right: icon.x + icon.width * (14 / 16) };

    expect(strokes.right - strokes.left).toBeGreaterThan(contact.width * 1.25);
    if (width >= 576) {
      // Na mesma linha. Entre os ícones de contato há 22px.
      expect(Math.abs(icon.y + icon.height / 2 - contact.y - contact.height / 2)).toBeLessThanOrEqual(1);
      expect(strokes.left - contact.x - contact.width).toBeGreaterThanOrEqual(28);
    } else {
      // No celular os contatos descem, e o ☰ fica ao lado do nome.
      const name = await page.getByRole('heading', { level: 1 }).boundingBox();
      expect(icon.y).toBeLessThan(name.y + name.height);
      expect(contact.y).toBeGreaterThan(icon.y + icon.height);
    }
    const content = await page.locator('.availability').evaluate((element) => {
      const wrap = element.closest('.wrap');
      return wrap.getBoundingClientRect().right - parseFloat(getComputedStyle(wrap).paddingRight);
    });
    expect(Math.abs(strokes.right - content)).toBeLessThanOrEqual(1);

    // Sem faixa: o conteúdo começa logo depois do header.
    const header = await page.getByRole('banner').boundingBox();
    expect(Math.abs((await page.locator('#inicio').boundingBox()).y - header.y - header.height)).toBeLessThanOrEqual(1);

    const button = await opener(page).boundingBox();
    await open(page);
    const close = await panel(page).getByRole('button', { name: 'Fechar menu' }).boundingBox();
    expect(Math.abs(close.x - button.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(close.y - button.y)).toBeLessThanOrEqual(1);
  });
}

test('com a fonte dobrada em 320px, dá para chegar a todas as seções do painel', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  await open(page);

  expect(await panel(page).evaluate((nav) => nav.scrollWidth - nav.clientWidth)).toBe(0);
  await panel(page).getByRole('link', { name: 'Certificações' }).click();
  await expect(panel(page)).toBeHidden();
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test('o menu com as seções continua na tela', async ({ page }) => {
    await page.goto('/');

    await expect(opener(page)).toBeHidden();
    await expect(panel(page).getByRole('link')).toHaveText(names);
    await panel(page).getByRole('link', { name: 'Certificações' }).click();
    await expect(page.locator('#certificacoes')).toBeInViewport();
  });
});
