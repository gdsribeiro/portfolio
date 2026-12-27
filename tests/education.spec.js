import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

const title = 'Formação e certificações';
const thesis = 'Preservando privacidade em navegadores agênticos: uma extensão para mascaramento de dados sensíveis';

test('mostra a formação e a certificação em uma só lista, sem logos das instituições', async ({ page }) => {
  const education = page.getByRole('region', { name: title, exact: true });

  await expect(education.getByRole('heading', { level: 3 })).toHaveText([
    'Bacharelado em Ciência da Computação',
    'Técnico em Informática',
    'MuleSoft Certified Developer - Level 1',
  ]);
  await expect(education).toContainText('Universidade Federal Fluminense (UFF)');
  await expect(education).toContainText('Instituto Federal do Rio de Janeiro (IFRJ)');
  await expect(education.getByRole('img')).toHaveCount(0);
});

test('a certificação fica junto da formação, sem seção própria', async ({ page }) => {
  const certification = page.getByRole('region', { name: title }).getByRole('listitem').filter({ hasText: 'MuleSoft' });

  await expect(certification.getByTestId('place')).toHaveText('Salesforce');
  await expect(certification.getByTestId('period')).toHaveText('fevereiro de 2026');
  await expect(page.getByRole('region', { name: 'Certificações', exact: true })).toHaveCount(0);
  await expect(page.locator('#formacao + section')).toHaveAccessibleName('Habilidades');
});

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
