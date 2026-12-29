import { expect, test } from '@playwright/test';

const thesis = 'Preservando privacidade em navegadores agênticos: uma extensão para mascaramento de dados sensíveis';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('mostra a formação em lista, sem logos das instituições', async ({ page }) => {
  const education = page.getByRole('region', { name: 'Formação', exact: true });

  await expect(education.getByRole('heading', { level: 3 })).toHaveText([
    'Bacharelado em Ciência da Computação',
    'Técnico em Informática',
  ]);
  await expect(education).toContainText('Universidade Federal Fluminense (UFF)');
  await expect(education).toContainText('Instituto Federal do Rio de Janeiro (IFRJ)');
  await expect(education.getByRole('img')).toHaveCount(0);
});

test('as certificações têm seção própria, depois da formação', async ({ page }) => {
  const certifications = page.getByRole('region', { name: 'Certificações' });

  await expect(certifications.getByRole('heading', { level: 3 })).toHaveText('MuleSoft Certified Developer - Level 1');
  await expect(certifications.getByTestId('period')).toHaveText('fevereiro de 2026');
  await expect(page.locator('#formacao + section')).toHaveAccessibleName('Certificações');
});

test('a certificação MuleSoft mostra o ID da credencial e o link de verificação', async ({ page }) => {
  const certifications = page.getByRole('region', { name: 'Certificações' });
  const link = certifications.getByRole('link', { name: 'Verificar a certificação MuleSoft', exact: true });

  await expect(certifications).toContainText('ID da credencial: 7472041');
  await expect(link).toHaveText('Verificar');
  await expect(link).toHaveAttribute('href', 'https://trailhead.salesforce.com/credentials/verification');
});

for (const width of [320, 390, 1440]) {
  test(`em ${width}px o selo da certificação fica à esquerda do nome`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const certifications = page.getByRole('region', { name: 'Certificações' });
    const badge = certifications.locator('img');

    // Decorativo: o nome da certificação já está escrito ao lado.
    await expect(badge).toHaveAttribute('alt', '');
    await expect(badge).toHaveAttribute('loading', 'lazy');
    await badge.scrollIntoViewIfNeeded();
    await expect.poll(() => badge.evaluate((image) => image.naturalWidth)).toBe(192);
    const image = await badge.boundingBox();
    const heading = await certifications.getByRole('heading', { level: 3 }).boundingBox();
    expect(image.width).toBe(96);
    // Fundo branco em círculo.
    expect(image.height).toBe(96);
    await expect(badge).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(badge).toHaveCSS('border-radius', '50%');
    expect(image.x + image.width).toBeLessThanOrEqual(heading.x);
  });
}

test('só o bacharelado mostra o título do TCC', async ({ page }) => {
  const entries = page.locator('#formacao .entry');

  await expect(entries.filter({ hasText: 'Bacharelado' })).toContainText(`TCC: ${thesis}`);
  await expect(entries.filter({ hasText: 'TCC' })).toHaveCount(1);
});

for (const width of [320, 390, 1440]) {
  test(`em ${width}px o link do TCC leva ao card do KM2S, abaixo do menu fixo`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.getByRole('link', { name: 'Ver o KM2S em Destaques' }).click();

    await expect(page).toHaveURL(/#highlight-km2s$/);
    const menuBottom = async () => {
      const { y, height } = await page.getByRole('navigation').boundingBox();
      return y + height;
    };
    // O card aparece desde o topo: a data, acima do título, também fica à vista.
    await expect.poll(async () => (await page.locator('#destaques .card-full').boundingBox()).y - await menuBottom())
      .toBeGreaterThanOrEqual(-1);
    await expect(page.locator('#highlight-km2s')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('navigation').locator('[aria-current="location"]')).toHaveText('Destaques');
  });
}

test('o Início fica só com o resumo', async ({ page }) => {
  await expect(page.getByRole('region', { name: 'Início' }).getByRole('region')).toHaveCount(0);
});
