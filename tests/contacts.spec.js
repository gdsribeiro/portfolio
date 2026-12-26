import { expect, test } from '@playwright/test';

const contacts = {
  GitHub: 'https://github.com/gdsribeiro',
  LinkedIn: 'https://www.linkedin.com/in/gdsribeiro',
  'E-mail': 'mailto:gdsribeiro.dev@gmail.com',
};

for (const [area, role] of [['header', 'banner'], ['footer', 'contentinfo']]) {
  test(`o ${area} tem os links de contato`, async ({ page }) => {
    await page.goto('/');

    for (const [name, href] of Object.entries(contacts)) {
      await expect(page.getByRole(role).getByRole('link', { name })).toHaveAttribute('href', href);
    }
  });
}
