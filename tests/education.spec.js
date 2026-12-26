import { expect, test } from '@playwright/test';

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

test('as certificações têm seção própria, seguida da faixa de habilidades', async ({ page }) => {
  const certifications = page.getByRole('region', { name: 'Certificações' });

  await expect(certifications.getByRole('heading', { level: 3 })).toHaveText('MuleSoft Certified Developer - Level 1');
  await expect(certifications.getByTestId('period')).toHaveText('fevereiro de 2026');
  await expect(page.locator('#certificacoes + section')).toHaveAccessibleName('Habilidades');
  await expect(page.locator('#formacao + section')).toHaveAccessibleName('Certificações');
});

test('o Início fica só com o resumo', async ({ page }) => {
  await expect(page.getByRole('region', { name: 'Início' }).getByRole('region')).toHaveCount(0);
});
