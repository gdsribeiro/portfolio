import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

// Fotos tratadas no build. O print do KM2S, o logo e o certificado ficam como estão.
const originals = ['src/assets/perfil.png', ...['bilro', 'maratonas', 'sarndbox'].flatMap(
  (folder) => readdirSync(join('src/assets', folder)).map((file) => join('src/assets', folder, file)),
)];
const hash = (buffer) => createHash('sha256').update(buffer).digest('hex');
const distHashes = () => readdirSync('dist/assets').map((file) => hash(readFileSync(join('dist/assets', file))));

// Blocos de um arquivo WebP (RIFF): é onde ficariam EXIF, XMP e perfil de cor.
function webpChunks(buffer) {
  const chunks = [];
  for (let offset = 12; offset + 8 <= buffer.length;) {
    const size = buffer.readUInt32LE(offset + 4);
    chunks.push(buffer.toString('latin1', offset, offset + 4));
    offset += 8 + size + (size % 2);
  }
  return chunks;
}

const profile = (page) => page.getByRole('img', { name: 'Foto de Gabriel Ribeiro' }).first();
const photos = (page) => page.locator('.photo:has(img[data-photo])');
const portrait = 'Gabriel Ribeiro com a camiseta da Maratona de Programação';
const dialogImage = (page) => page.getByRole('dialog', { name: 'Foto ampliada' }).getByRole('img');

// Espera a foto carregar e devolve o tamanho do arquivo baixado.
async function fileSize(image) {
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth)).toBeGreaterThan(0);
  return image.evaluate((element) => ({ width: element.naturalWidth, height: element.naturalHeight }));
}

async function download(page, path) {
  const response = await page.request.get(new URL(path, page.url()).href);
  expect(response.ok(), path).toBe(true);
  return response.body();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/#destaques');
});

test('as fotos são publicadas em WebP, sem metadados', async ({ page }) => {
  await expect(photos(page)).toHaveCount(12);
  const sources = [await profile(page).getAttribute('src')];
  for (const button of await photos(page).all()) {
    sources.push(await button.getByRole('img').getAttribute('src'), await button.getAttribute('data-zoom'));
  }

  for (const source of sources) {
    expect(source).toMatch(/\.webp$/);
    const chunks = webpChunks(await download(page, source));
    for (const metadata of ['EXIF', 'XMP ', 'ICCP']) expect(chunks, source).not.toContain(metadata);
  }
});

test('nenhum arquivo original vai para a dist', () => {
  const published = distHashes();

  expect(originals).toHaveLength(13);
  for (const file of originals) expect(published, file).not.toContain(hash(readFileSync(file)));
});

test('o print do KM2S continua sendo o original', () => {
  expect(distHashes()).toContain(hash(readFileSync('src/assets/km2s/km2s-after.png')));
});

test('as miniaturas têm até 400 px, e a foto de perfil, 432 px', async ({ page }) => {
  expect(await fileSize(profile(page))).toEqual({ width: 432, height: 432 });
  for (const image of await page.locator('.thumbs img[data-photo]').all()) {
    expect((await fileSize(image)).width).toBeLessThanOrEqual(400);
  }
});

test('o zoom tem mais resolução que a miniatura e só é baixado ao ampliar', async ({ page }) => {
  const requests = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  const button = page.getByRole('button', { name: 'Ampliar foto: Grupo com balões na Maratona de Programação' });
  await page.reload();
  const thumbnail = await fileSize(button.getByRole('img'));
  const zoom = await button.getAttribute('data-zoom');
  await page.waitForLoadState('networkidle');

  expect(requests).not.toContain(zoom);
  await button.click();
  await expect(dialogImage(page)).toHaveAttribute('src', zoom);
  expect((await fileSize(dialogImage(page))).width).toBe(1600);
  expect(thumbnail.width).toBe(400);
  expect(requests).toContain(zoom);
});

// maratona3 perde a direita e a parte de baixo, em todas as telas.
const cropped = { width: 720, height: 1000 };
const portraitButton = (page) => page.getByRole('button', { name: `Ampliar foto: ${portrait}` });

for (const width of [768, 1440]) {
  test(`em ${width}px a foto das competições é a recortada, no card e no zoom`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const image = portraitButton(page).getByRole('img');

    expect(await fileSize(image)).toEqual(cropped);
    const box = await image.boundingBox();
    expect(box.width / box.height).toBeCloseTo(0.72, 2);
    expect(box.height).toBeLessThan(450);
    await portraitButton(page).click();
    expect(await fileSize(dialogImage(page))).toEqual(cropped);
  });
}

// Ao lado do texto, a foto define a altura do card ou a acompanha: sem faixas.
for (const width of [1024, 1440]) {
  test(`em ${width}px a foto das competições preenche a altura do card`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const image = portraitButton(page).getByRole('img');
    await fileSize(image);
    const card = await page.getByRole('article', { name: 'Competições de programação' }).boundingBox();

    expect(Math.abs(card.height - (await image.boundingBox()).height)).toBeLessThan(2);
  });
}

// No celular (abaixo de 700px) os cards não têm foto no topo: ela é a primeira miniatura.
const mainPhotos = [
  ['Bilros e Algoritmos', 'Tela do Bilros e Algoritmos com os comandos que desenham a renda'],
  ['Construção da SARndbox', 'Equipe ao lado do pôster sobre a construção da caixa de areia'],
  ['Competições de programação', portrait],
];

for (const width of [390, 699]) {
  for (const [title, description] of mainPhotos) {
    test(`em ${width}px a foto principal de ${title} é a primeira miniatura`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const requests = [];
      page.on('request', (request) => requests.push(new URL(request.url()).pathname));
      await page.reload();
      const card = page.getByRole('article', { name: title });
      const button = card.getByRole('button', { name: `Ampliar foto: ${description}` });
      const thumbnails = card.locator('.thumbs .photo');

      await expect(card.locator('.photo-main')).toHaveCount(0);
      await expect(button).toHaveCount(1);
      await expect(thumbnails).toHaveCount(4);
      await expect(thumbnails.first()).toHaveAccessibleName(`Ampliar foto: ${description}`);
      expect((await fileSize(button.getByRole('img'))).width).toBeLessThanOrEqual(400);
      const heights = await Promise.all((await thumbnails.all()).map(async (thumbnail) => {
        await fileSize(thumbnail.getByRole('img'));
        return Math.round((await thumbnail.getByRole('img').boundingBox()).height);
      }));
      expect(new Set(heights).size).toBe(1);
      const zoom = await button.getAttribute('data-zoom');
      await page.waitForLoadState('networkidle');
      expect(requests).not.toContain(zoom);

      await button.click();
      await expect(dialogImage(page)).toHaveAttribute('src', zoom);
      await page.keyboard.press('Escape');
      await expect(button).toBeFocused();
    });
  }
}

test('a partir de 700px a foto principal fica no topo e não se repete nas miniaturas', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 });

  for (const [title, description] of mainPhotos) {
    const card = page.getByRole('article', { name: title });
    await expect(card.locator('.photo-main')).toHaveAccessibleName(`Ampliar foto: ${description}`);
    await expect(card.getByRole('button', { name: `Ampliar foto: ${description}` })).toHaveCount(1);
    await expect(card.locator('.thumbs .photo')).toHaveCount(3);
  }
});

test('a foto principal muda de lugar quando a tela muda de largura', async ({ page }) => {
  const main = page.locator('.photo-main');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(main).toHaveCount(0);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(main).toHaveCount(3);
});

test.describe('antes de o JavaScript rodar', () => {
  test.use({ javaScriptEnabled: false });

  test('o espaço da foto das competições já está reservado', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const box = await page.locator('img[data-photo="maratonas/maratona3.jpeg"]').boundingBox();

    expect(box.width / box.height).toBeCloseTo(0.72, 2);
  });

  test('no celular não sobra espaço para uma foto no topo dos cards', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const photo of await page.locator('.photo-main').all()) await expect(photo).toBeHidden();
  });
});

// width e height reservam o espaço antes de a foto chegar.
test('as fotos reservam o espaço na proporção do arquivo', async ({ page }) => {
  for (const image of await page.locator('.photo img[data-photo]').all()) {
    const { width, height } = await fileSize(image);
    const declared = Number(await image.getAttribute('width')) / Number(await image.getAttribute('height'));
    expect(Math.abs(width / height / declared - 1), await image.getAttribute('alt')).toBeLessThan(0.01);
  }
});
