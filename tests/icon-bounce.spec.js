import { expect, test } from '@playwright/test';

const region = (page) => page.getByRole('region', { name: 'Habilidades' });
// As duas cópias da lista, para o loop.
const icons = (page, name) => page.locator(`.marquee img[alt="${name}"]`);
const bouncing = (page) => page.locator('.icon-bounce-layer img');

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
  await icons(page, name).first().click({ force: true }); // a faixa não para de andar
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
  test(`em ${width}px o ícone bate uma vez no chão da faixa e segue até o fim da página`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openCarousel(page);

    await click(page, 'JavaScript');

    // Percorre a animação quadro a quadro, sem depender do relógio.
    const { frames, pageBottom } = await bouncing(page).evaluate((img) => {
      const animation = img.getAnimations()[0];
      animation.pause();
      const strip = document.querySelector('.skills');
      const end = animation.effect.getComputedTiming().endTime;
      return {
        pageBottom: document.documentElement.scrollHeight,
        frames: Array.from({ length: 1000 }, (_, index) => {
          animation.currentTime = (end * index) / 1000;
          const box = img.getBoundingClientRect();
          return { top: box.top + scrollY, below: strip.getBoundingClientRect().bottom - box.bottom };
        }),
      };
    });

    // A batida: desce até o chão da faixa e volta a subir. Só acontece uma vez.
    const turns = frames.filter(({ top }, index) => index > 0 && index < frames.length - 1
      && top > frames[index - 1].top && top >= frames[index + 1].top);
    expect(turns).toHaveLength(1);
    expect(Math.abs(turns[0].below)).toBeLessThan(3);
    expect(frames.at(-1).top).toBeGreaterThan(pageBottom - 60);

    await bouncing(page).evaluate((img) => img.getAnimations()[0].finish());
    await expect(bouncing(page)).toHaveCount(0);
  });
}

test('ícones diferentes quicam ao mesmo tempo, sem repetir o que já saiu do lugar', async ({ page }) => {
  await openCarousel(page);

  await click(page, 'JavaScript');
  await click(page, 'TypeScript');
  // O lugar vazio não solta um segundo ícone.
  await icons(page, 'JavaScript').first().click({ force: true });

  await expect(bouncing(page)).toHaveCount(2);
});

test('nada acontece para quem reduz movimentos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCarousel(page);

  await icons(page, 'JavaScript').first().click({ force: true });

  await expect(bouncing(page)).toHaveCount(0);
  await expect(icons(page, 'JavaScript').first()).toHaveCSS('opacity', '1');
});

test('o ícone passa por trás dos cards e do menu', async ({ page }) => {
  await openCarousel(page);
  await click(page, 'JavaScript');

  for (const selector of ['.highlights .card-body', '.repo-card', '.site-nav']) {
    const covered = await page.evaluate((target) => {
      const cover = document.querySelector(target);
      cover.scrollIntoView({ block: 'center', behavior: 'instant' });
      const box = cover.getBoundingClientRect();
      const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];

      // Leva o ícone para cima do alvo e vê quem fica na frente.
      const img = document.querySelector('.icon-bounce-layer img');
      for (const animation of img.getAnimations()) {
        animation.pause();
        animation.currentTime = 0; // sem deslocamento
      }
      img.style.pointerEvents = 'auto';
      img.style.left = `${x + scrollX - img.width / 2}px`;
      img.style.top = `${y + scrollY - img.height / 2}px`;
      return cover.contains(document.elementFromPoint(x, y));
    }, selector);

    expect(covered, selector).toBe(true);
  }
});
