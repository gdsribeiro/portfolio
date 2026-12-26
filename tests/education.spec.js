import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('mostra a formação e a certificação em uma seção própria', async ({ page }) => {
  const education = page.getByRole('region', { name: 'Formação', exact: true });
  const certifications = education.getByRole('region', { name: 'Certificações' });

  await expect(education.getByRole('heading', { level: 3 })).toHaveText([
    'Bacharelado em Ciência da Computação',
    'Técnico em Informática',
    'Certificações',
  ]);
  await expect(education.getByRole('img', { name: 'Instituto Federal' })).toBeVisible();
  await expect(education.getByRole('img', { name: 'UFF' })).toBeVisible();
  await expect(certifications.getByRole('heading', { level: 4 })).toHaveText('MuleSoft Certified Developer - Level 1');
});

test('o Início fica com as habilidades, sem formação nem certificações', async ({ page }) => {
  const home = page.getByRole('region', { name: 'Início' });

  await expect(home.getByRole('region', { name: 'Habilidades' })).toBeVisible();
  await expect(home.getByRole('region', { name: 'Formação' })).toHaveCount(0);
  await expect(home.getByRole('region', { name: 'Certificações' })).toHaveCount(0);
});
