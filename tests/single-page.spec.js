import { expect, test } from '@playwright/test';

// A navegação é só HTML e CSS.
test.use({ javaScriptEnabled: false });

// Sem JavaScript, a fonte que chega depois desloca um pouco o link direto.
// Aqui ela fica de fora, para testar só a navegação em HTML e CSS.
test.beforeEach(async ({ page }) => {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
});

// O menu tem cinco botões; Habilidades entra na sequência sem botão.
const names = ['Início', 'Experiência', 'Formação', 'Destaques', 'Projetos'];
const sections = ['Início', 'Experiência', 'Formação', 'Habilidades', 'Destaques', 'Projetos'];
// O botão "Formação" leva à seção com o título completo.
const titles = { Formação: 'Formação e certificações' };
const section = (page, name) => page.getByRole('region', { name: titles[name] ?? name, exact: true });
const menuLink = (page, name) => page.getByRole('navigation').getByRole('link', { name, exact: true });

// A rolagem é suave, então espera a seção encostar no menu fixo.
// O Início volta ao topo da página, para mostrar o header de novo.
async function expectAtTop(page, name) {
  await expect.poll(async () => {
    if (name === 'Início') return Math.abs((await page.getByRole('banner').boundingBox()).y);
    const menu = await page.getByRole('navigation').boundingBox();
    return Math.abs((await section(page, name).boundingBox()).y - menu.y - menu.height);
  }).toBeLessThan(2);
}

test('mostra todas as seções em sequência', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('main').getByRole('heading', { level: 2 })).toHaveText(sections.map((name) => titles[name] ?? name));
  let previousBottom = 0;
  for (const name of sections) {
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
  for (const width of [390, 1280]) {
    test(`o link direto #${hash} abre na seção ${name} em ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 720 });
      await page.goto(`/#${hash}`);

      await expectAtTop(page, name);
    });
  }
}

test('um endereço desconhecido abre no topo da página', async ({ page }) => {
  await page.goto('/#nao-existe');

  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(section(page, 'Início')).toBeVisible();
});
