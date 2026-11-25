import { test, expect } from '@playwright/test';

for (const path of ['./', './cv', './work/work-02']) {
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
