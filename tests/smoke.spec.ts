import { test, expect } from '@playwright/test';

test('wide screens center the gallery, project pages, and CV on the same grid', async ({ page }) => {
  for (const [width, height] of [[2560, 1440], [3840, 2160]]) {
    await page.setViewportSize({ width, height });
    for (const [path, selector, contentWidth] of [
      ['./', 'main .grid', 1440],
      ['./work/showreel', 'main article', 1440],
      ['./work/dragon-vfx', 'main article', 1440],
      ['./cv', 'main article', 800],
    ] as const) {
      await page.goto(path);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      const leftEdge = (clientWidth - 1440) / 2;
      const content = (await page.locator(selector).boundingBox())!;
      const brand = (await page.getByRole('link', { name: 'NUKUVV', exact: true }).boundingBox())!;
      expect(content.x).toBeCloseTo(leftEdge);
      expect(content.width).toBeCloseTo(contentWidth);
      expect(brand.x).toBeCloseTo(leftEdge);

      if (path === './work/dragon-vfx') {
        const still = (await page.locator('.side-still.left').boundingBox())!;
        const video = (await page.locator('video').boundingBox())!;
        expect(still.width).toBeGreaterThan(content.width / 5);
        expect(video.width).toBeLessThan(content.width * 0.6);
      }
    }
  }
});

test('top bar navigates between pages and underlines the current link', async ({ page }) => {
  await page.goto('./');
  const bar = page.getByRole('banner');
  const brand = bar.getByRole('link', { name: 'NUKUVV', exact: true });
  await expect(brand).toBeVisible();
  await brand.hover();
  await expect(brand).toHaveCSS('background-image', 'none');
  await expect(brand).toHaveCSS('text-decoration-line', 'none');
  await expect(brand).toHaveCSS('transition-duration', '0s');
  await expect(page).toHaveTitle('NUKUVV');

  const current = bar.getByRole('link').and(bar.locator('nav [aria-current="page"]'));
  await expect(current).toHaveText('GALLERY');
  await expect(current).toHaveCSS('background-size', '100% 2px');

  await bar.getByRole('link', { name: 'CV' }).click();
  await expect(page).toHaveURL(/\/cv\/?$/);
  await expect(page).toHaveTitle('CV — NUKUVV');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'CV — NUKUVV');
  await expect(current).toHaveText('CV');
  await expect(current).toHaveCSS('background-size', '100% 2px');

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

for (const path of ['./', './cv']) {
  test(`the current header link scrolls to the top (${path})`, async ({ page }) => {
    await page.goto(path);
    const url = page.url();
    const bar = page.getByRole('banner');
    const current = bar.getByRole('link').and(bar.locator('nav [aria-current="page"]'));
    const scrollY = () => page.evaluate(() => window.scrollY);
    await page.evaluate(() => {
      document.body.style.minHeight = '5000px';
      window.scrollTo(0, 300);
    });
    await expect(bar).toHaveClass(/topbar--hidden/);
    await page.evaluate(() => window.scrollTo(0, 200));
    await expect(bar).not.toHaveClass(/topbar--hidden/);
    await expect.poll(scrollY).toBe(200);

    await current.click();
    await expect.poll(scrollY).toBe(0);
    await expect(page).toHaveURL(url);
    await expect(page.locator('body')).toHaveCSS('min-height', '5000px');
    await expect(current).toHaveCSS('background-size', '100% 2px');
    await expect(current).toHaveCSS('transition-duration', '0s');
    await expect(current).toHaveCSS('animation-name', 'none');

    await page.evaluate(() => window.scrollTo(0, 300));
    await expect(bar).toHaveClass(/topbar--hidden/);
    await current.focus();
    await current.press('Enter');
    await expect.poll(scrollY).toBe(0);
    await expect(page).toHaveURL(url);
    await expect(current).toBeFocused();
  });
}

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

test('mobile and tablet headers fit the navigation without a gap between wrapped rows', async ({ page }) => {
  await page.goto('./');
  const bar = page.getByRole('banner');
  const brand = bar.getByRole('link', { name: 'NUKUVV', exact: true });
  const nav = bar.getByRole('navigation');

  for (const width of [320, 375, 421, 485, 767, 768, 820, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(bar).toHaveCSS('row-gap', '0px');
    const brandBox = (await brand.boundingBox())!;
    const navBox = (await nav.boundingBox())!;
    if (navBox.y >= brandBox.y + brandBox.height) {
      expect(navBox.y).toBeCloseTo(brandBox.y + brandBox.height);
    } else {
      expect(navBox.x - (brandBox.x + brandBox.width)).toBeGreaterThanOrEqual(12);
    }
    expect(navBox.x + navBox.width).toBeLessThanOrEqual(width);
  }
});
