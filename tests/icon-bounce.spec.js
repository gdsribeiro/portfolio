import { expect, test } from '@playwright/test';

const region = (page) => page.getByRole('region', { name: 'Habilidades' });
// As duas cópias da lista, para o loop.
const icons = (page, name) => page.locator(`.marquee img[alt="${name}"]`);
const bouncing = (page) => page.locator('.skills .icon-bounce-layer img');

const pageSize = (page) => page.evaluate(() => {
  const { scrollWidth, scrollHeight } = document.documentElement;
  return { scrollWidth, scrollHeight, track: document.querySelector('.marquee-track').scrollWidth };
});

// Pula para o fim do quique, sem esperar o tempo dele.
const finish = (page) => page.evaluate(() => {
  for (const animation of document.getAnimations()) {
    if (animation.effect.target.closest('.icon-bounce-layer')) animation.finish();
  }
});

async function openCarousel(page) {
  await page.goto('/');
  await region(page).scrollIntoViewIfNeeded();
  await expect(icons(page, 'JavaScript')).toHaveCount(2);
}

async function click(page, name) {
  await page.locator('.marquee').hover(); // pausa a faixa
  await icons(page, name).first().click();
}

test('o ícone clicado quica, some e volta à faixa', async ({ page }) => {
  await openCarousel(page);
  const before = await pageSize(page);

  await click(page, 'JavaScript');

  await expect(bouncing(page)).toHaveCount(1);
  await expect(page.locator('.icon-bounce-layer')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.icon-bounce-layer')).toHaveCSS('pointer-events', 'none');
  for (const copy of await icons(page, 'JavaScript').all()) {
    await expect(copy).toHaveCSS('opacity', '0');
  }
  expect(await pageSize(page)).toEqual(before);

  await finish(page);

  await expect(bouncing(page)).toHaveCount(0);
  for (const copy of await icons(page, 'JavaScript').all()) {
    await expect(copy).toHaveCSS('opacity', '1');
  }
  expect(await pageSize(page)).toEqual(before);
});

for (const width of [390, 1440]) {
  test(`em ${width}px o ícone quica sem sair da faixa e some no chão dela`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openCarousel(page);

    await click(page, 'JavaScript');

    // Percorre a animação quadro a quadro, sem depender do relógio.
    const frames = await bouncing(page).evaluate((img) => {
      const animation = img.getAnimations()[0];
      animation.pause();
      const strip = document.querySelector('.skills').getBoundingClientRect();
      const end = animation.effect.getComputedTiming().endTime;
      return Array.from({ length: 400 }, (_, index) => {
        animation.currentTime = (end * index) / 400;
        const box = img.getBoundingClientRect();
        return { above: box.top - strip.top, below: strip.bottom - box.bottom, opacity: Number(getComputedStyle(img).opacity) };
      });
    });

    expect(Math.min(...frames.map(({ above }) => above))).toBeGreaterThanOrEqual(0);
    expect(Math.min(...frames.map(({ below }) => below))).toBeGreaterThanOrEqual(-0.5);
    // Cada vez que chega ao chão conta uma batida.
    const landings = frames.filter(({ below }, index) => below < 2 && frames[index - 1]?.below >= 2);
    expect(landings.length).toBeGreaterThanOrEqual(3);
    expect(frames.at(-1).below).toBeLessThan(1);
    expect(frames.at(-1).opacity).toBeLessThan(0.1);

    await bouncing(page).evaluate((img) => img.getAnimations()[0].play());
    await expect(bouncing(page)).toHaveCount(0);
  });
}

test('ícones diferentes quicam ao mesmo tempo, sem repetir o que já saiu do lugar', async ({ page }) => {
  await openCarousel(page);

  await click(page, 'JavaScript');
  await click(page, 'TypeScript');
  // O lugar vazio não solta um segundo ícone.
  await icons(page, 'JavaScript').first().click();

  await expect(bouncing(page)).toHaveCount(2);
});

test('nada acontece para quem reduz movimentos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCarousel(page);

  await icons(page, 'JavaScript').first().click();

  await expect(bouncing(page)).toHaveCount(0);
  await expect(icons(page, 'JavaScript').first()).toHaveCSS('opacity', '1');
});
