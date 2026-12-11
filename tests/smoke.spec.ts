import { test, expect } from '@playwright/test';

test('top bar navigates between pages and disables the current item', async ({ page }) => {
  await page.goto('./');
  const bar = page.getByRole('banner');
  const brand = bar.getByRole('link', { name: 'NUKUVV DESIGN' });
  await expect(brand).toBeVisible();
  await brand.hover();
  await expect(brand).toHaveCSS('background-image', 'none');
  await expect(brand).toHaveCSS('text-decoration-line', 'none');
  await expect(brand).toHaveCSS('transition-duration', '0s');
  await expect(page).toHaveTitle('NUKUVV DESIGN');

  const current = bar.getByRole('navigation').locator('[aria-current="page"]');
  await expect(current).toHaveText('GALLERY');
  await expect(current).toHaveCSS('background-size', '100% 2px');
  await expect(current).toHaveCSS('pointer-events', 'none');
  await expect(current).toHaveCSS('transition-duration', '0s');
  await expect(bar.getByRole('link', { name: 'GALLERY' })).toHaveCount(0);

  await bar.getByRole('link', { name: 'CV' }).click();
  await expect(page).toHaveURL(/\/cv\/?$/);
  await expect(page).toHaveTitle('CV - NUKUVV DESIGN');
  await expect(current).toHaveText('CV');
  await expect(current).toHaveCSS('background-size', '100% 2px');
  await expect(current).toHaveCSS('pointer-events', 'none');
  await expect(current).toHaveCSS('transition-duration', '0s');
  await expect(bar.getByRole('link', { name: 'CV' })).toHaveCount(0);

  await bar.getByRole('link', { name: 'GALLERY' }).click();
  await expect(page).toHaveURL(/\/$/);

  await bar.getByRole('link', { name: 'CV' }).click();
  await brand.click();
  await expect(page).toHaveURL(/\/$/);

  const galleryUrl = page.url();
  const scrollY = () => page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.scrollTo(0, 300));
  await expect(bar).toHaveClass(/topbar--hidden/);
  await brand.focus();
  await brand.press('Enter');
  await expect.poll(scrollY).toBe(0);
  await expect(page).toHaveURL(galleryUrl);
  await expect(brand).toBeFocused();

  await page.evaluate(() => window.scrollTo(0, 300));
  await expect.poll(scrollY).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await brand.click();
  await expect.poll(scrollY).toBe(0);
  await expect(page).toHaveURL(galleryUrl);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => bar.evaluate((element) => element.getBoundingClientRect().bottom))
    .toBeLessThanOrEqual(0);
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
    if (navBox.y >= brandBox.y + brandBox.height) {
      expect(navBox.y - (brandBox.y + brandBox.height)).toBeGreaterThanOrEqual(12);
    } else {
      expect(navBox.x - (brandBox.x + brandBox.width)).toBeGreaterThanOrEqual(12);
    }
    expect(navBox.x + navBox.width).toBeLessThanOrEqual(width);
  }
});
