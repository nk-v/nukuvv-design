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

  test('animates in both directions without reversing for tiny scroll changes', async ({ page }) => {
    await page.goto('./');
    const bar = page.getByRole('banner');
    const bottom = () => bar.evaluate((el) => el.getBoundingClientRect().bottom);
    await bar.evaluate((el: HTMLElement) => {
      document.body.style.minHeight = '5000px';
      const transitions: string[] = [];
      el.addEventListener('transitionend', (event) => {
        if (event.target === el && event.propertyName === 'transform') {
          transitions.push(el.classList.contains('topbar--hidden') ? 'hide' : 'show');
          el.dataset.testTransitions = transitions.join(' ');
        }
      });
    });

    const scrollTo = (y: number) => page.evaluate(async (position) => {
      window.scrollTo(0, position);
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    }, y);

    const height = await bottom();
    await scrollTo(800);
    for (const y of [798, 796, 794]) {
      await scrollTo(y);
      await expect(bar).toHaveClass(/topbar--hidden/, { timeout: 500 });
    }
    await expect(bar).toHaveAttribute('data-test-transitions', 'hide');
    await expect.poll(bottom).toBeLessThanOrEqual(0);

    await scrollTo(792);
    await expect(bar).toHaveAttribute('data-test-transitions', 'hide show');
    await expect.poll(bottom).toBe(height);

    await scrollTo(794);
    await expect(bar).not.toHaveClass(/topbar--hidden/, { timeout: 500 });
  });
});
