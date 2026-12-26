import { expect, test } from '@playwright/test';

// A navegação é só HTML e CSS.
test.use({ javaScriptEnabled: false });

const names = ['Início', 'Experiência', 'Formação', 'Destaques', 'Projetos'];
const section = (page, name) => page.getByRole('region', { name, exact: true });
const menuLink = (page, name) => page.getByRole('navigation').getByRole('link', { name, exact: true });

// A rolagem é suave, então espera a seção chegar ao topo da tela.
async function expectAtTop(page, name) {
  await expect.poll(async () => Math.abs((await section(page, name).boundingBox()).y)).toBeLessThan(2);
}

test('mostra todas as seções em sequência', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('main').getByRole('heading', { level: 2 })).toHaveText(names);
  let previousBottom = 0;
  for (const name of names) {
    await expect(section(page, name)).toBeVisible();
    const box = await section(page, name).boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(previousBottom);
    previousBottom = box.y + box.height;
  }
});

test('cada botão do menu rola até a sua seção, sem esconder as outras', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('navigation').getByRole('link')).toHaveText(names);

  // Do fim para o começo, para a rolagem acontecer nos dois sentidos.
  for (const name of [...names].reverse()) {
    await menuLink(page, name).click();

    await expectAtTop(page, name);
    for (const other of names) await expect(section(page, other)).toBeVisible();
  }
});

for (const [hash, name] of [['inicio', 'Início'], ['experiencia', 'Experiência'], ['formacao', 'Formação'], ['destaques', 'Destaques'], ['projetos', 'Projetos']]) {
  test(`o link direto #${hash} abre na seção ${name}`, async ({ page }) => {
    await page.goto(`/#${hash}`);

    await expectAtTop(page, name);
  });
}

test('um endereço desconhecido abre no topo da página', async ({ page }) => {
  await page.goto('/#nao-existe');

  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(section(page, 'Início')).toBeVisible();
});
