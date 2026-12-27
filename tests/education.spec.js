import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

const title = 'Formação e certificações';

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

test('o Início fica só com o resumo', async ({ page }) => {
  await expect(page.getByRole('region', { name: 'Início' }).getByRole('region')).toHaveCount(0);
});
