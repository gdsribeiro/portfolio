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

  const instagram = event.getByRole('link', { name: 'Instagram @ostratech_meetup', exact: true });
  await expect(instagram).toHaveAttribute('href', 'https://www.instagram.com/ostratech_meetup/');
  await expect(instagram).toHaveText('@ostratech_meetup');
  await expect(instagram.locator('i.bi-instagram')).toHaveAttribute('aria-hidden', 'true');
  const video = event.getByRole('link', { name: '1ª edição do OstraTech' });
  await expect(video).toHaveAttribute('href', 'https://www.youtube.com/watch?v=2sPeZLLYi1c');
  await expect(video.locator('img')).toBeVisible();
});

const ostratechRows = (page) => page.locator('article[aria-labelledby="event-ostratech"] .video').evaluateAll((rows) => rows.map((row) => {
  const [thumb, label] = row.children;
  const box = (element) => element.getBoundingClientRect();
  const icon = thumb.querySelector('.bi-instagram');
  return {
    href: row.href,
    thumb: { x: box(thumb).x, y: box(thumb).y, width: box(thumb).width, height: box(thumb).height, bottom: box(thumb).bottom },
    label: { x: box(label).x, bottom: box(label).bottom },
    top: box(row).top,
    bottom: box(row).bottom,
    // Distância, na horizontal, entre o centro do ícone e o da coluna.
    offCenter: icon && Math.abs(box(icon).x + box(icon).width / 2 - box(thumb).x - box(thumb).width / 2),
  };
}));

for (const [width, font] of [[1440, '100%'], [390, '100%'], [320, '100%'], [320, '200%']]) {
  test(`em ${width}px, com a fonte em ${font}, a linha do Instagram se alinha à do vídeo e vem logo abaixo`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.addStyleTag({ content: `:root { font-size: ${font}; }` });
    await page.evaluate(() => document.fonts.ready);

    const [video, instagram, ...others] = await ostratechRows(page);

    expect(others).toEqual([]);
    expect(video.href).toContain('youtube.com');
    expect(instagram.href).toContain('instagram.com');
    expect(instagram.thumb.x).toBeCloseTo(video.thumb.x, 0);
    expect(instagram.thumb.width).toBeCloseTo(video.thumb.width, 0);
    expect(instagram.thumb.height).toBeLessThan(video.thumb.height); // sem a altura de miniatura
    expect(instagram.label.x).toBeCloseTo(video.label.x, 0);
    expect(instagram.top).toBeGreaterThan(video.bottom);
    expect(instagram.top - video.bottom).toBeLessThan(24 * parseFloat(font) / 100);
    expect(instagram.offCenter).toBeLessThan(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('o Instagram mostra só o ícone, sem bloco nem sombra, com o mesmo destaque do vídeo', async ({ page }) => {
  await page.goto('/#destaques');
  const event = page.getByRole('article', { name: 'Organização do OstraTech' });
  const instagram = event.getByRole('link', { name: 'Instagram @ostratech_meetup' });

  await expect(instagram.locator('.video-thumb')).toHaveCount(0);
  const column = instagram.locator('.video-icon');
  await expect(column).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(column).toHaveCSS('box-shadow', 'none');

  for (const link of [event.getByRole('link', { name: '1ª edição do OstraTech' }), instagram]) {
    await link.hover();
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
    await expect(link).toHaveCSS('text-decoration-color', 'rgb(47, 191, 155)');
    await expect(link).toHaveCSS('color', 'rgb(255, 255, 255)');
  }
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

const km2sIntro = (page) => page.locator('#destaques .card-full').evaluate((card) => {
  const rect = (selector) => {
    const { top, bottom, left, right, width, height } = card.querySelector(selector).getBoundingClientRect();
    return { top, bottom, left, right, width, height };
  };
  // Onde as letras terminam, não a caixa: é o que se vê ao lado do logo.
  const range = document.createRange();
  const textRight = Math.max(...[...card.querySelectorAll('h3, .card-lead')].flatMap((element) => {
    range.selectNodeContents(element);
    return [...range.getClientRects()].map((line) => line.right);
  }));
  return { logo: rect('.card-logo'), title: rect('h3'), lead: rect('.card-lead'), date: rect('.card-date'), intro: rect('.card-intro'), textRight, cardRight: card.getBoundingClientRect().right };
});

test('o logo do KM2S é decorativo, vem do próprio site e não entra em Projetos', async ({ page }) => {
  await page.goto('/');
  const logo = page.locator('#destaques .card-logo');

  await expect(page.locator('#highlight-km2s')).toHaveAccessibleName('Keep My Secrets Secret (KM2S)');
  await expect(logo).toHaveAttribute('alt', '');
  await expect(logo).not.toHaveAttribute('src', /km2s\.gdsribeiro\.com\.br/);
  await logo.scrollIntoViewIfNeeded();
  await expect.poll(() => logo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('#projetos .card-logo, #projetos h3 img')).toHaveCount(0);
});

// Em 768px o parágrafo quebra em mais linhas, e o logo tem de crescer junto.
for (const width of [768, 1440]) {
  test(`em ${width}px o logo do KM2S tem a altura do título mais o parágrafo`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    await expect.poll(async () => {
      const { logo, title, lead } = await km2sIntro(page);
      return Math.max(Math.abs(logo.top - title.top), Math.abs(logo.bottom - lead.bottom));
    }).toBeLessThan(3);

    const { logo, title, lead, date, textRight } = await km2sIntro(page);
    expect(title.left).toBeCloseTo(date.left, 0);
    expect(lead.left).toBeCloseTo(date.left, 0);
    expect(textRight).toBeLessThanOrEqual(logo.left); // a caixa do título pode passar por baixo
    expect(logo.width / logo.height).toBeCloseTo(66 / 80.5, 1); // sem distorção
  });
}

for (const width of [768, 1024, 1440, 1920]) {
  test(`em ${width}px o logo do KM2S fica no meio do espaço entre o texto e a borda`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    await expect.poll(async () => {
      const { logo, textRight, cardRight } = await km2sIntro(page);
      return Math.abs((logo.left - textRight) - (cardRight - logo.right));
    }).toBeLessThan(2);

    const { logo, textRight } = await km2sIntro(page);
    expect(logo.left).toBeGreaterThan(textRight);
  });
}

test('o logo do KM2S acompanha a largura quando a janela muda', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto('/');

  for (const width of [1440, 390, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(async () => {
      const { logo, title, lead } = await km2sIntro(page);
      return width < 700 ? logo.height < 50 : Math.abs(logo.height - (lead.bottom - title.top)) < 3;
    }, `${width}px`).toBe(true);
  }
});

// Em 700px o título quebraria ao lado de um logo grande: segue pequeno.
for (const width of [390, 700]) {
  test(`em ${width}px o logo do KM2S fica pequeno, à direita do título`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const { logo, title, lead, date, intro } = await km2sIntro(page);
    const reserved = await page.locator('#highlight-km2s').evaluate((element) => parseFloat(getComputedStyle(element).paddingRight));

    expect(logo.height).toBeLessThan(50);
    expect(logo.right).toBeCloseTo(intro.right, 0);
    expect(logo.top).toBeCloseTo(title.top, 0);
    expect(title.right - reserved).toBeLessThanOrEqual(logo.left);
    expect(title.left).toBeCloseTo(date.left, 0);
    expect(lead.left).toBeCloseTo(date.left, 0);
    expect(lead.top).toBeGreaterThanOrEqual(logo.bottom);
  });
}

for (const font of ['100%', '200%']) {
  test(`em 320px, com a fonte em ${font}, o card do KM2S não rola para o lado`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    await page.addStyleTag({ content: `:root { font-size: ${font}; }` });

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const { logo, lead } = await km2sIntro(page);
    expect(lead.top).toBeGreaterThanOrEqual(logo.bottom);
  });
}
