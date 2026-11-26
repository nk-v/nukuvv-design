import { test, expect } from '@playwright/test';

test('CV page renders MDX sections and a PDF link', async ({ page }) => {
  await page.goto('./cv');
  for (const name of ['Experience', 'Education', 'Skills', 'Contact']) {
    const heading = page.getByRole('heading', { level: 2, name });
    await expect(heading).toBeVisible();
    await expect(heading).toHaveCSS('font-family', /^"?Helvetica Neue"?,/);
    await expect(heading).toHaveCSS('font-weight', '500');
  }
  const pdf = page.getByRole('link', { name: /download pdf/i });
  await expect(pdf).toBeVisible();
  await expect(pdf).toHaveAttribute('href', /\.pdf$/);
});

test('CV page is responsive without horizontal overflow', async ({ page }) => {
  for (const width of [320, 375, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./cv');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    const heading = page.getByRole('heading', { level: 1 });
    const headingSize = await heading.evaluate((element) => getComputedStyle(element).fontSize);
    await expect(heading).toHaveCSS('font-weight', '400');
    const bar = page.getByRole('banner');
    const brand = bar.getByRole('link', { name: 'NUKUVV DESIGN' });
    await expect(brand).toHaveCSS('font-size', headingSize);
    await expect(brand).toHaveCSS('font-weight', '500');
    await expect(brand).toHaveCSS('font-family', /^"?Helvetica Neue"?,/);
    const brandLineCount = await brand.evaluate(async (element) => {
      const range = document.createRange();
      await document.fonts.ready;
      range.selectNodeContents(element);
      return range.getClientRects().length;
    });
    expect(brandLineCount).toBe(1);
    const controls = await bar.getByRole('navigation').getByRole('link').all();
    for (const control of controls) {
      await expect(control).toHaveCSS('font-size', headingSize);
      await expect(control).toHaveCSS('font-weight', '400');
    }
    await expect(page.getByRole('heading', { name: 'Contact' })).toBeVisible();
  }
});
