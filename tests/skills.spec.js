import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('mostra as habilidades por categoria', async ({ page }) => {
  const skills = page.getByRole('region', { name: 'Habilidades' });

  await expect(skills.getByRole('term')).toHaveText([
    'Linguagens',
    'Front-end',
    'Back-end',
    'IA e automação',
    'Bancos de dados',
    'Cloud e DevOps',
    'Arquitetura',
    'Idiomas',
  ]);
  await expect(skills).toContainText('TypeScript');
});

test('mostra a formação e a certificação', async ({ page }) => {
  const education = page.getByRole('region', { name: 'Formação' });
  const certifications = page.getByRole('region', { name: 'Certificações' });

  await expect(education.getByRole('heading', { level: 4 })).toHaveText([
    'Bacharelado em Ciência da Computação',
    'Técnico em Informática',
  ]);
  await expect(certifications).toContainText('MuleSoft Certified Developer');
});

test('mostra os ícones do Devicon nas tecnologias', async ({ page }) => {
  const icons = page.getByRole('region', { name: 'Habilidades' }).locator('img');

  await expect(icons).toHaveCount(24);
  for (const icon of await icons.all()) {
    await icon.scrollIntoViewIfNeeded();
    await expect(icon).toHaveJSProperty('complete', true);
    expect(await icon.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
  }
});
