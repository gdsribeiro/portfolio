import { expect, test } from '@playwright/test';

const current = (page) => page.getByRole('navigation').locator('[aria-current="location"]');

test('na rolagem, o header sai da tela e o menu fica fixo no topo', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.scrollTo({ top: 2500, behavior: 'instant' }));

  await expect(page.getByRole('banner')).not.toBeInViewport();
  await expect(page.getByRole('navigation')).toBeInViewport({ ratio: 1 });
  expect((await page.getByRole('navigation').boundingBox()).y).toBe(0);
});

test('os botões do menu ficam centralizados', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const links = page.getByRole('navigation').getByRole('link');
  const first = await links.first().boundingBox();
  const last = await links.last().boundingBox();
  const { clientWidth } = await page.evaluate(() => ({ clientWidth: document.documentElement.clientWidth }));

  expect(Math.abs((first.x + last.x + last.width) / 2 - clientWidth / 2)).toBeLessThan(2);
});

test('o botão mostra a linha verde com o mouse em cima e a tira quando ele sai', async ({ page }) => {
  await page.goto('/');
  const link = page.getByRole('navigation').getByRole('link', { name: 'Projetos' });
  await expect(link).toHaveCSS('border-bottom-color', 'rgba(0, 0, 0, 0)');

  await link.hover();
  await expect(link).toHaveCSS('border-bottom-color', 'rgb(45, 255, 158)');
  // O destaque da seção atual continua no lugar.
  await expect(current(page)).toHaveText(['Início']);

  await page.mouse.move(5, 500);
  await expect(link).toHaveCSS('border-bottom-color', 'rgba(0, 0, 0, 0)');
});

test('o botão da seção atual fica destacado conforme a rolagem', async ({ page }) => {
  await page.goto('/');
  await expect(current(page)).toHaveText(['Início']);
  await expect(current(page)).toHaveCSS('border-bottom-color', 'rgb(45, 255, 158)');

  for (const [id, name] of [['experiencia', 'Experiência'], ['destaques', 'Destaques'], ['projetos', 'Projetos'], ['title-skills', 'Destaques'], ['formacao', 'Formação'], ['certificacoes', 'Certificações'], ['cursos', 'Certificações'], ['inicio', 'Início']]) {
    await page.evaluate((target) => document.getElementById(target).scrollIntoView({ behavior: 'instant' }), id);
    await expect(current(page)).toHaveText([name]);
  }
});

test('o clique destaca o botão, mesmo quando a seção não alcança o topo', async ({ page }) => {
  // Tela mais alta que o conteúdo, para a página não ter rolagem.
  await page.setViewportSize({ width: 1280, height: 10000 });
  await page.goto('/');
  await page.getByRole('navigation').getByRole('link', { name: 'Projetos' }).click();

  await expect(current(page)).toHaveText(['Projetos']);
});

test('o clique não passa o destaque pelas seções do caminho', async ({ page }) => {
  await page.goto('/');
  // A montagem das tags no meio da rolagem atrasaria os eventos dela.
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => {
    window.seen = [];
    new MutationObserver(() => {
      window.seen.push(document.querySelector('nav [aria-current]')?.textContent);
    }).observe(document.querySelector('nav'), { attributes: true, subtree: true, attributeFilter: ['aria-current'] });
  });
  await page.getByRole('navigation').getByRole('link', { name: 'Projetos' }).click();
  await expect.poll(async () => (await page.locator('#projetos').boundingBox()).y).toBeLessThan(200);
  await page.waitForTimeout(300);

  expect([...new Set(await page.evaluate(() => window.seen))]).toEqual(['Projetos']);
});

test('um intervalo sem quadros no meio da rolagem não solta o destaque do clique', async ({ page }) => {
  // O relógio falso adianta os timers da página sem parar a rolagem nativa.
  await page.clock.install();
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => {
    window.seen = [];
    new MutationObserver(() => {
      window.seen.push(document.querySelector('nav [aria-current]')?.textContent);
    }).observe(document.querySelector('nav'), { attributes: true, subtree: true, attributeFilter: ['aria-current'] });
  });
  await page.getByRole('navigation').getByRole('link', { name: 'Projetos' }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  await page.clock.runFor(200);
  await expect.poll(async () => (await page.locator('#projetos').boundingBox()).y).toBeLessThan(200);

  expect([...new Set(await page.evaluate(() => window.seen))]).toEqual(['Projetos']);
});
