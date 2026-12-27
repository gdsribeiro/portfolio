import { expect, test } from '@playwright/test';

test('a seção Destaques mostra o KM2S com estudo de caso e site', async ({ page }) => {
  await page.goto('/#destaques');

  const highlight = page.getByRole('article', { name: 'Keep My Secrets Secret (KM2S)' });

  await expect(highlight).toContainText('Trabalho de Conclusão de Curso (TCC)');
  for (const term of ['Problema', 'Decisão', 'Resultado']) {
    await expect(highlight.getByRole('term').filter({ hasText: term })).toBeVisible();
  }
  await expect(highlight.getByRole('link')).toHaveText(['Abrir o site do KM2S']);
  await expect(highlight.getByRole('link', { name: 'Abrir o site do KM2S' })).toHaveAttribute('href', 'https://km2s.gdsribeiro.com.br');
});

test('a seção Destaques mostra os projetos e os eventos na ordem escolhida', async ({ page }) => {
  await page.goto('/#destaques');
  const section = page.getByRole('region', { name: 'Destaques', exact: true });

  await expect(section.getByRole('heading', { level: 3 })).toHaveText([
    'Keep My Secrets Secret (KM2S)',
    'Organização do OstraTech',
    'Edição de vídeo na Semana de Computação',
    'Bilros e Algoritmos',
    'Construção da SARndbox',
  ]);
});

test('o OstraTech tem o link do Instagram e a miniatura do vídeo da 1ª edição', async ({ page }) => {
  await page.goto('/#destaques');
  const event = page.getByRole('article', { name: 'Organização do OstraTech' });

  await expect(event.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
    'href',
    'https://www.instagram.com/ostratech_meetup/',
  );
  const video = event.getByRole('link', { name: '1ª edição do OstraTech' });
  await expect(video).toHaveAttribute('href', 'https://www.youtube.com/watch?v=2sPeZLLYi1c');
  await expect(video.locator('img')).toBeVisible();
});

test('a edição de vídeo mostra dois vídeos e abre os outros três com o botão', async ({ page }) => {
  await page.goto('/#destaques');
  const event = page.getByRole('article', { name: 'Edição de vídeo na Semana de Computação' });
  const links = event.getByRole('link');
  const more = event.getByRole('button', { name: 'Ver mais 3 vídeos' });

  await expect(links).toHaveCount(2);
  await expect(links.first()).toHaveAttribute('href', 'https://www.youtube.com/watch?v=cQRcmdSzAig');
  await expect(more).toHaveAttribute('aria-expanded', 'false');

  await more.click();
  await expect(links).toHaveCount(5);
  const less = event.getByRole('button', { name: 'Ver menos' });
  await expect(less).toHaveAttribute('aria-expanded', 'true');

  await less.click();
  await expect(links).toHaveCount(2);
});

test('as miniaturas dos vídeos vêm do YouTube', async ({ page }) => {
  await page.goto('/#destaques');
  await page.getByRole('button', { name: 'Ver mais 3 vídeos' }).click();
  const thumbnails = page.locator('#destaques a[href*="youtube.com"] img');

  await expect(thumbnails).toHaveCount(6);
  for (const thumbnail of await thumbnails.all()) {
    await thumbnail.scrollIntoViewIfNeeded();
    await expect(thumbnail).toHaveJSProperty('complete', true);
    expect(await thumbnail.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
    const video = new URL(await thumbnail.evaluate((element) => element.closest('a').href)).searchParams.get('v');
    await expect(thumbnail).toHaveAttribute('src', `https://i.ytimg.com/vi/${video}/mqdefault.jpg`);
  }
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('todos os vídeos ficam visíveis, sem o botão', async ({ page }) => {
    await page.goto('/');
    const event = page.getByRole('article', { name: 'Edição de vídeo na Semana de Computação' });

    await expect(event.getByRole('link')).toHaveCount(5);
    await expect(event.getByRole('button')).toHaveCount(0);
  });
});

test('o KM2S ocupa a largura toda, e SARndbox e Bilros têm miniaturas no fim', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const box = (name) => page.getByRole('article', { name }).boundingBox();
  const [km2s, sarndbox, bilros] = [await box('Keep My Secrets Secret'), await box('Construção da SARndbox'), await box('Bilros e Algoritmos')];

  expect(sarndbox.y).toBe(bilros.y);
  expect(sarndbox.width).toBeCloseTo(bilros.width, 0);
  expect(sarndbox.x + sarndbox.width - bilros.x).toBeCloseTo(km2s.width, 0);

  for (const [name, thumbnails] of [['Construção da SARndbox', 3], ['Bilros e Algoritmos', 3]]) {
    const article = page.getByRole('article', { name });
    const photos = article.getByRole('button', { name: /^Ampliar foto/ });
    const title = await article.getByRole('heading').boundingBox();
    const link = await article.getByRole('link').boundingBox();

    await expect(photos).toHaveCount(thumbnails + 1);
    expect((await photos.first().boundingBox()).y).toBeLessThan(title.y);
    for (const photo of (await photos.all()).slice(1)) expect((await photo.boundingBox()).y).toBeGreaterThan(link.y);
  }
});

test('as datas dos destaques têm o mês por extenso', async ({ page }) => {
  await page.goto('/');
  const dates = page.locator('#destaques .card-date').getByTestId('period');
  await expect(dates.filter({ hasText: ' de ' })).toHaveText(['junho de 2023', 'outubro de 2022']);
});

test('o card do KM2S em Destaques mostra o logo ao lado do título, sem mudar o nome', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  const title = page.locator('#highlight-km2s');
  const logo = title.locator('img');

  await expect(title).toHaveAccessibleName('Keep My Secrets Secret (KM2S)');
  await expect(logo).toHaveAttribute('alt', '');
  await expect(logo).not.toHaveAttribute('src', /km2s\.gdsribeiro\.com\.br/);
  await logo.scrollIntoViewIfNeeded();
  await expect.poll(() => logo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);

  // Alinhado à primeira linha, e o texto, mesmo quebrado, fica ao lado.
  const { image, text } = await title.evaluate((heading) => {
    const range = document.createRange();
    range.selectNodeContents(heading.lastChild);
    const rect = (box) => ({ left: box.left, right: box.right, top: box.top, height: box.height });
    return {
      image: rect(heading.querySelector('img').getBoundingClientRect()),
      text: [...range.getClientRects()].map(rect),
    };
  });

  expect(text.length).toBeGreaterThan(1);
  for (const line of text) expect(line.left).toBeGreaterThanOrEqual(image.right);
  expect(Math.abs(image.top + image.height / 2 - (text[0].top + text[0].height / 2))).toBeLessThan(5);

  await expect(page.locator('#projetos img[src*="km2s"], #projetos h3 img')).toHaveCount(0);
});
