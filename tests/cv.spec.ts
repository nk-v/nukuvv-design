import { test, expect } from '@playwright/test';

test('CV page renders MDX sections and a PDF link', async ({ page }) => {
  await page.goto('./cv');
  for (const name of ['Experience', 'Education', 'Skills', 'Contact']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
  }
  const pdf = page.getByRole('link', { name: /download pdf/i });
  await expect(pdf).toBeVisible();
  await expect(pdf).toHaveAttribute('href', /\.pdf$/);
});

test('CV page is responsive without horizontal overflow', async ({ page }) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./cv');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    await expect(page.getByRole('heading', { name: 'Contact' })).toBeVisible();
  }
});
