import { expect, test } from '@playwright/test';

test('a seção Destaques mostra o KM2S com estudo de caso e site', async ({ page }) => {
  await page.goto('/#destaques');

  const highlight = page.getByRole('article', { name: 'Keep My Secrets Secret (KM2S)' });

  await expect(highlight).toContainText('Trabalho de Conclusão de Curso (TCC)');
  for (const term of ['Problema', 'Decisão', 'Resultado']) {
    await expect(highlight.getByRole('term').filter({ hasText: term })).toBeVisible();
  }
  await expect(highlight.getByRole('link')).toHaveText(['Site']);
  await expect(highlight.getByRole('link', { name: 'Site' })).toHaveAttribute('href', 'https://km2s.gdsribeiro.com.br');
});

test('a seção Destaques reúne os projetos e os eventos', async ({ page }) => {
  await page.goto('/#destaques');
  const section = page.getByRole('region', { name: 'Destaques', exact: true });

  await expect(section.getByRole('heading', { level: 3 })).toHaveText([
    'Keep My Secrets Secret (KM2S)',
    'Bilros e Algoritmos',
    'Construção da SARndbox',
    'Organização do OstraTech',
    'Edição de vídeo na Semana de Computação',
  ]);
});

test('o OstraTech tem os links do Instagram e do YouTube', async ({ page }) => {
  await page.goto('/#destaques');
  const event = page.getByRole('article', { name: 'Organização do OstraTech' });

  await expect(event.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
    'href',
    'https://www.instagram.com/ostratech_meetup/',
  );
  await expect(event.getByRole('link', { name: 'YouTube' })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=2sPeZLLYi1c',
  );
});

test('a edição de vídeo lista os cinco vídeos editados', async ({ page }) => {
  await page.goto('/#destaques');
  const links = page.getByRole('article', { name: 'Edição de vídeo na Semana de Computação' }).getByRole('link');

  await expect(links).toHaveCount(5);
  await expect(links.first()).toHaveAttribute('href', 'https://www.youtube.com/watch?v=cQRcmdSzAig');
});
