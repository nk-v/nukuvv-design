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

test('mobile header keeps a gap between the brand and navigation', async ({ page }) => {
  await page.goto('./');
  const bar = page.getByRole('banner');
  const brand = bar.getByRole('link', { name: 'NUKUVV DESIGN' });
  const nav = bar.getByRole('navigation');

  for (const width of [320, 375, 421, 485]) {
    await page.setViewportSize({ width, height: 800 });
    const brandBox = (await brand.boundingBox())!;
    const navBox = (await nav.boundingBox())!;
    expect(navBox.y).toBeLessThan(brandBox.y + brandBox.height);
    expect(navBox.x - (brandBox.x + brandBox.width)).toBeGreaterThanOrEqual(12);
    expect(navBox.x + navBox.width).toBeLessThanOrEqual(width);
  }
});
