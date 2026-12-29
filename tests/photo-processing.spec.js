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

// maratona3: inteira quando fica ao lado do texto; no celular, em cima dele,
// com a altura completa e a direita cortada.
const versions = [
  { width: 390, ratio: 9 / 16, card: { width: 720, height: 1280 }, zoom: { width: 720, height: 1280 } },
  { width: 547, ratio: 9 / 16, card: { width: 720, height: 1280 }, zoom: { width: 720, height: 1280 } },
  { width: 548, ratio: 3 / 4, card: { width: 800, height: 1067 }, zoom: { width: 960, height: 1280 } },
  { width: 1440, ratio: 3 / 4, card: { width: 800, height: 1067 }, zoom: { width: 960, height: 1280 } },
];
const portraitButton = (page) => page.getByRole('button', { name: `Ampliar foto: ${portrait}` });

for (const { width, ratio, card, zoom } of versions) {
  test(`em ${width}px a foto das competições usa a versão certa e só ela é baixada`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const requests = new Set();
    page.on('request', (request) => {
      if (request.url().includes('maratona3')) requests.add(new URL(request.url()).pathname);
    });
    await page.reload();
    const image = portraitButton(page).getByRole('img');

    expect(await fileSize(image)).toEqual(card);
    await page.waitForLoadState('networkidle');
    expect([...requests]).toEqual([await image.getAttribute('src')]);
    const box = await image.boundingBox();
    expect(box.width / box.height).toBeCloseTo(ratio, 2);
    const title = await page.getByRole('heading', { name: 'Competições de programação' }).boundingBox();
    expect(title.y >= box.y + box.height).toBe(ratio < 0.6);

    await portraitButton(page).click();
    expect(await fileSize(dialogImage(page))).toEqual(zoom);
  });
}

test('a foto das competições troca de versão quando a tela muda de largura', async ({ page }) => {
  const image = portraitButton(page).getByRole('img');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => (await fileSize(image)).width).toBe(720);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(async () => (await fileSize(image)).width).toBe(800);
});

test.describe('antes de o JavaScript rodar', () => {
  test.use({ javaScriptEnabled: false });

  for (const { width, ratio } of versions) {
    test(`em ${width}px o espaço da foto das competições já está reservado`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const box = await page.locator('img[data-photo="maratonas/maratona3.jpeg"]').boundingBox();

      expect(box.width / box.height).toBeCloseTo(ratio, 2);
    });
  }
});

// width e height reservam o espaço antes de a foto chegar.
test('as fotos reservam o espaço na proporção do arquivo', async ({ page }) => {
  for (const image of await page.locator('.photo img[data-photo]').all()) {
    const { width, height } = await fileSize(image);
    const declared = Number(await image.getAttribute('width')) / Number(await image.getAttribute('height'));
    expect(Math.abs(width / height / declared - 1), await image.getAttribute('alt')).toBeLessThan(0.01);
  }
});
