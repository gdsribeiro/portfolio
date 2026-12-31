import { expect, test } from '@playwright/test';

const list = (page) => page.getByRole('list', { name: 'Repositórios' });
const visibleCards = (page) => list(page).locator(':scope > li').filter({ visible: true });
// O nome é exato porque o botão dos vídeos também começa com "Ver mais".
const more = (page) => page.locator('#projetos').getByRole('button', { name: 'Ver mais', exact: true });
const less = (page) => page.locator('#projetos').getByRole('button', { name: 'Ver menos', exact: true });
const button = (page) => page.locator('#projetos .toggle');
// Pelo CSS: no celular o menu fica recolhido, fora da árvore de acessibilidade.
const current = (page) => page.locator('.site-nav [aria-current="location"]');
const videos = (page) => page.getByRole('article', { name: 'Edição de vídeo na Semana de Computação' });

test.describe('em 390px', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('mostra os 4 primeiros cards e abre os demais com o botão', async ({ page }) => {
    await page.goto('/');

    await expect(visibleCards(page).getByRole('heading', { level: 3 })).toHaveText([
      'Este portfólio',
      'Keep My Secrets Secret (KM2S)',
      'Jogo da cobrinha em Rust',
      'PIADA PURA',
    ]);
    await expect(more(page)).toHaveAttribute('aria-expanded', 'false');
    const id = await more(page).getAttribute('aria-controls');
    await expect(list(page)).toHaveAttribute('id', id);

    await more(page).click();
    await expect(visibleCards(page)).toHaveCount(13);
    await expect(less(page)).toHaveAttribute('aria-expanded', 'true');

    await less(page).click();
    await expect(visibleCards(page)).toHaveCount(4);
    await expect(more(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('pelo teclado, o foco continua no botão ao abrir e ao recolher', async ({ page }) => {
    await page.goto('/');
    await more(page).focus();

    await page.keyboard.press('Enter');
    await expect(less(page)).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(more(page)).toBeFocused();
    await expect(more(page)).toBeInViewport();
  });

  test('ao abrir, o quinto card aparece na tela', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await more(page).click();

    await expect(page.getByRole('heading', { name: 'Resgatistas MQTT' })).toBeInViewport();
  });

  test('ao recolher, o botão fica no mesmo lugar da tela, em Projetos', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await more(page).click();
    await less(page).evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const before = (await button(page).boundingBox()).y;

    await less(page).click();

    // Até 1px de folga: a rolagem é arredondada.
    expect(Math.abs((await button(page).boundingBox()).y - before)).toBeLessThanOrEqual(1);
    await expect(page.getByRole('heading', { name: 'PIADA PURA' })).toBeInViewport();
    await expect(current(page)).toHaveText(['Projetos']);
  });

  test('com a lista recolhida, o menu destaca Projetos e a seção seguinte', async ({ page }) => {
    await page.goto('/#projetos');
    await expect(current(page)).toHaveText(['Projetos']);
    await expect(visibleCards(page)).toHaveCount(4);

    await page.evaluate(() => document.getElementById('formacao').scrollIntoView({ behavior: 'instant' }));
    await expect(current(page)).toHaveText(['Formação']);
  });

  test('os botões de Projetos e dos vídeos são independentes', async ({ page }) => {
    await page.goto('/');

    await videos(page).getByRole('button', { name: 'Ver mais 3 vídeos' }).click();
    await expect(videos(page).getByRole('link')).toHaveCount(5);
    await expect(visibleCards(page)).toHaveCount(4);

    await more(page).click();
    await videos(page).getByRole('button', { name: 'Ver menos' }).click();
    await expect(videos(page).getByRole('link')).toHaveCount(2);
    await expect(visibleCards(page)).toHaveCount(13);
    await expect(videos(page).getByRole('button', { name: 'Ver mais 3 vídeos' })).toBeVisible();
  });
});

for (const [width, cards, buttons] of [[320, 4, 1], [699, 4, 1], [700, 13, 0], [1440, 13, 0]]) {
  test(`em ${width}px, Projetos tem ${cards} cards visíveis e ${buttons} botão`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');

    await expect(visibleCards(page)).toHaveCount(cards);
    await expect(page.locator('#projetos').getByRole('button')).toHaveCount(buttons);
  });
}

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test('todos os cards ficam visíveis, sem o botão', async ({ page }) => {
    await page.goto('/');

    await expect(visibleCards(page)).toHaveCount(13);
    await expect(page.locator('#projetos').getByRole('button')).toHaveCount(0);
  });
});
