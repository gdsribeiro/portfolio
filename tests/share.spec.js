import { expect, test } from '@playwright/test';

const address = 'https://gdsribeiro.com.br/';

const home = (page) => page.getByRole('region', { name: 'Início' });
const share = (page) => home(page).getByRole('button', { name: 'Compartilhar', exact: true });
const contact = (page) => home(page).getByRole('link', { name: 'Entre em contato', exact: true });
const notice = (page) => home(page).getByRole('status');

// O menu do aparelho e a área de transferência são trocados por dublês, que
// anotam o que receberam. `share: null` é um navegador sem menu; `share` e
// `copy` com um texto falham com esse nome de erro.
const stub = (page, options) => page.addInitScript(({ share, copy }) => {
  window.shared = [];
  window.copied = [];
  const fail = (name) => Promise.reject(new DOMException('falhou', name));

  Object.defineProperty(Navigator.prototype, 'share', {
    configurable: true,
    value: share === null ? undefined : (data) => {
      window.shared.push(data);
      return share ? fail(share) : Promise.resolve();
    },
  });
  Object.defineProperty(Navigator.prototype, 'clipboard', {
    configurable: true,
    get: () => ({
      writeText: (text) => {
        if (copy) return fail(copy);
        window.copied.push(text);
        return Promise.resolve();
      },
    }),
  });
}, { share: '', copy: '', ...options });

const calls = (page) => page.evaluate(() => ({ shared: window.shared, copied: window.copied }));

test('com o menu do aparelho, envia o título e o endereço principal', async ({ page }) => {
  await stub(page);
  await page.goto('/');

  await share(page).click();

  expect(await calls(page)).toEqual({
    shared: [{ title: 'Gabriel Ribeiro | Portfólio', url: address }],
    copied: [],
  });
  await expect(notice(page)).toBeEmpty();
});

test('sem o menu do aparelho, copia o endereço e avisa', async ({ page }) => {
  await stub(page, { share: null });
  await page.goto('/');
  // A região do aviso já existe antes do clique: só assim o leitor de tela o lê.
  await expect(notice(page)).toBeAttached();
  await expect(notice(page)).toBeEmpty();

  await share(page).click();

  await expect(notice(page)).toHaveText('Link copiado');
  await expect(notice(page)).toBeVisible();
  expect((await calls(page)).copied).toEqual([address]);
});

test('cancelar o compartilhamento não copia nem mostra aviso', async ({ page }) => {
  await stub(page, { share: 'AbortError' });
  await page.goto('/');

  await share(page).click();

  await expect.poll(async () => (await calls(page)).shared.length).toBe(1);
  expect((await calls(page)).copied).toEqual([]);
  await expect(notice(page)).toBeEmpty();
});

test('se o menu do aparelho falhar, copia o endereço', async ({ page }) => {
  await stub(page, { share: 'NotAllowedError' });
  await page.goto('/');

  await share(page).click();

  await expect(notice(page)).toHaveText('Link copiado');
  expect((await calls(page)).copied).toEqual([address]);
});

test('se a cópia falhar, mostra o endereço para copiar à mão', async ({ page }) => {
  await stub(page, { share: null, copy: 'NotAllowedError' });
  await page.goto('/');

  await share(page).click();

  await expect(notice(page)).toHaveText(`Não foi possível copiar. O endereço é ${address}`);
});

test('o botão é secundário e fica ao lado de "Entre em contato"', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await expect(share(page)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(share(page)).toHaveCSS('border-top-color', 'rgb(47, 191, 155)');
  await expect(contact(page)).toHaveCSS('background-color', 'rgb(45, 255, 158)');
  const first = await contact(page).boundingBox();
  const second = await share(page).boundingBox();
  expect(second.y).toBeCloseTo(first.y, 0);
  expect(second.height).toBeCloseTo(first.height, 0);
  expect(second.x).toBeGreaterThan(first.x + first.width);
});

test('o botão tem o ícone de compartilhar, fora do nome lido pelo leitor de tela', async ({ page }) => {
  await page.goto('/');

  const icon = share(page).locator('.bi-share-fill');
  await expect(icon).toBeVisible();
  await expect(icon).toHaveAttribute('aria-hidden', 'true');
});

test('o ícone não fica colado no texto', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  const space = await share(page).evaluate((button) => {
    const text = document.createRange();
    text.selectNodeContents(button.lastChild);
    // O último retângulo é o da palavra: antes dele pode vir o do espaço.
    text.setStart(button.lastChild, button.lastChild.textContent.indexOf('C'));
    return text.getBoundingClientRect().left - button.querySelector('.bi').getBoundingClientRect().right;
  });
  expect(space).toBeGreaterThanOrEqual(10);
});

test('o botão mostra o foco pelo teclado', async ({ page }) => {
  await page.goto('/');
  await contact(page).focus();
  await page.keyboard.press('Tab');

  await expect(share(page)).toBeFocused();
  await expect(share(page)).toHaveCSS('outline-style', 'solid');
  await expect(share(page)).toHaveCSS('outline-color', 'rgb(45, 255, 158)');
});

// Fonte ampliada pelo navegador, e não por CSS: as media queries acompanham.
for (const width of [320, 390, 1440]) {
  for (const font of [16, 32]) {
    test(`em ${width}px, com a fonte em ${font}px, os botões e o aviso cabem na tela`, async ({ page }) => {
      const session = await page.context().newCDPSession(page);
      await session.send('Page.enable');
      await session.send('Page.setFontSizes', { fontSizes: { standard: font } });
      await stub(page, { share: null, copy: 'NotAllowedError' });
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      await share(page).click();
      await expect(notice(page)).toContainText(address);

      for (const element of [contact(page), share(page), notice(page)]) {
        const box = await element.boundingBox();
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
      for (const element of [contact(page), share(page)]) {
        expect((await element.boundingBox()).height).toBeGreaterThanOrEqual(44);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
}

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('o botão não aparece', async ({ page }) => {
    await page.goto('/');

    await expect(contact(page)).toBeVisible();
    await expect(page.locator('.share-button')).toHaveCount(1);
    await expect(page.locator('.share-button')).toBeHidden();
  });
});
