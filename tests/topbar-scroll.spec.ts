import { test, expect } from '@playwright/test';

for (const path of ['./', './cv', './work/hands']) {
  test(`top bar hides on scroll down and reveals on scroll up (${path})`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => {
      document.body.style.minHeight = '5000px';
    });
    const bar = page.getByRole('banner');
    const bottom = () => bar.evaluate((el) => el.getBoundingClientRect().bottom);

    expect(await bottom()).toBeGreaterThan(0);

    await page.mouse.wheel(0, 800);
    await expect.poll(bottom).toBeLessThanOrEqual(0);

    await page.mouse.wheel(0, -100);
    await expect.poll(bottom).toBeGreaterThan(0);

    await page.mouse.wheel(0, -2000);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    expect(await bottom()).toBeGreaterThan(0);
  });
}

test.describe('mobile top bar', () => {
  test.use({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });

  test('animates through viewport height changes and ignores tiny scroll reversals', async ({ page }) => {
    await page.goto('./');
    const bar = page.getByRole('banner');
    const bottom = () => bar.evaluate((el) => el.getBoundingClientRect().bottom);
    const positions = await bar.evaluateHandle((el) => {
      document.body.style.minHeight = '5000px';
      const positions = new Set<number>();
      const sample = () => {
        const { bottom, height } = el.getBoundingClientRect();
        if (bottom > 1 && bottom < height - 1) positions.add(Math.round(bottom));
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
      return positions;
    });

    const scrollTo = (y: number) => page.evaluate(async (position) => {
      window.scrollTo(0, position);
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    }, y);

    const height = await bottom();
    await scrollTo(800);
    await page.setViewportSize({ width: 390, height: 720 });
    await positions.evaluate((values) => values.clear());
    for (const y of [798, 796, 794]) {
      await scrollTo(y);
      await expect(bar).toHaveClass(/topbar--hidden/, { timeout: 500 });
    }
    await expect.poll(bottom).toBeLessThanOrEqual(0);
    expect(await positions.evaluate((values) => values.size)).toBeGreaterThanOrEqual(2);

    await scrollTo(792);
    await page.setViewportSize({ width: 390, height: 664 });
    await positions.evaluate((values) => values.clear());
    await expect.poll(bottom).toBe(height);
    expect(await positions.evaluate((values) => values.size)).toBeGreaterThanOrEqual(2);

    await scrollTo(794);
    await expect(bar).not.toHaveClass(/topbar--hidden/, { timeout: 500 });
  });
});
