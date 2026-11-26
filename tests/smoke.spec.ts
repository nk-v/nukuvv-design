import { test, expect } from '@playwright/test';

test('top bar shows brand, GALLERY and CV and they navigate', async ({ page }) => {
  await page.goto('./');
  const bar = page.getByRole('banner');
  const brand = bar.getByRole('link', { name: 'NUKUVV DESIGN' });
  await expect(brand).toBeVisible();
  await expect(page).toHaveTitle('NUKUVV DESIGN');

  await bar.getByRole('link', { name: 'CV' }).click();
  await expect(page).toHaveURL(/\/cv\/?$/);
  await expect(page).toHaveTitle('CV - NUKUVV DESIGN');

  await bar.getByRole('link', { name: 'GALLERY' }).click();
  await expect(page).toHaveURL(/\/$/);

  await bar.getByRole('link', { name: 'CV' }).click();
  await brand.click();
  await expect(page).toHaveURL(/\/$/);
});

test('base style is uppercase sans-serif black and white', async ({ page }) => {
  await page.goto('./');
  const s = await page.evaluate(() => {
    const c = getComputedStyle(document.body);
    return { t: c.textTransform, bg: c.backgroundColor, color: c.color };
  });
  expect(s.t).toBe('uppercase');
  expect(s.bg).toBe('rgb(255, 255, 255)');
  expect(s.color).toBe('rgb(0, 0, 0)');
});
