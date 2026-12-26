import { expect, test } from '@playwright/test';

test('a seção Projetos destaca o KM2S com estudo de caso e site', async ({ page }) => {
  await page.goto('/#projetos');

  const highlight = page.getByRole('article', { name: 'Keep My Secrets Secret (KM2S)' });

  await expect(highlight).toContainText('Trabalho de Conclusão de Curso (TCC)');
  for (const term of ['Problema', 'Decisão', 'Resultado']) {
    await expect(highlight.getByRole('term').filter({ hasText: term })).toBeVisible();
  }
  await expect(highlight.getByRole('link')).toHaveText(['Site']);
  await expect(highlight.getByRole('link', { name: 'Site' })).toHaveAttribute('href', 'https://km2s.gdsribeiro.com.br');
});
