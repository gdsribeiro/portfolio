import { expect, test } from '@playwright/test';

const region = (page) => page.getByRole('region', { name: 'Habilidades' });
// As duas cópias da lista, para o loop.
const icons = (page, name) => page.locator(`.marquee img[alt="${name}"]`);
const falling = (page) => page.locator('.icon-drop-layer img');

const pageSize = (page) => page.evaluate(() => {
  const { scrollWidth, scrollHeight } = document.documentElement;
  return { scrollWidth, scrollHeight, track: document.querySelector('.marquee-track').scrollWidth };
});

// Pula para o fim da queda, sem esperar o tempo dela.
const land = (page) => page.evaluate(() => {
  for (const animation of document.getAnimations()) {
    if (animation.effect.target.closest('.icon-drop-layer')) animation.finish();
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

test('o ícone clicado cai, some no fim e volta à faixa', async ({ page }) => {
  await openCarousel(page);
  const before = await pageSize(page);

  await click(page, 'JavaScript');

  await expect(falling(page)).toHaveCount(1);
  await expect(page.locator('.icon-drop-layer')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.icon-drop-layer')).toHaveCSS('pointer-events', 'none');
  for (const copy of await icons(page, 'JavaScript').all()) {
    await expect(copy).toHaveCSS('opacity', '0');
  }
  expect(await pageSize(page)).toEqual(before);

  await land(page);

  await expect(falling(page)).toHaveCount(0);
  for (const copy of await icons(page, 'JavaScript').all()) {
    await expect(copy).toHaveCSS('opacity', '1');
  }
  expect(await pageSize(page)).toEqual(before);
});

test('a queda termina sozinha no fim da página', async ({ page }) => {
  await openCarousel(page);

  await click(page, 'JavaScript');

  const bottom = await falling(page).evaluate((img) => {
    const animation = img.getAnimations()[0];
    animation.pause();
    // Último quadro antes de sumir.
    animation.currentTime = animation.effect.getComputedTiming().endTime - 1;
    return document.documentElement.scrollHeight - (img.getBoundingClientRect().bottom + scrollY);
  });
  expect(Math.abs(bottom)).toBeLessThan(2);

  await falling(page).evaluate((img) => img.getAnimations()[0].play());
  await expect(falling(page)).toHaveCount(0);
});

test('ícones diferentes caem ao mesmo tempo, sem repetir o que já caiu', async ({ page }) => {
  await openCarousel(page);

  await click(page, 'JavaScript');
  await click(page, 'TypeScript');
  // O lugar vazio não solta um segundo ícone.
  await icons(page, 'JavaScript').first().click();

  await expect(falling(page)).toHaveCount(2);
});

test('nada acontece para quem reduz movimentos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCarousel(page);

  await icons(page, 'JavaScript').first().click();

  await expect(falling(page)).toHaveCount(0);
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
      const img = document.querySelector('.icon-drop-layer img');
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
