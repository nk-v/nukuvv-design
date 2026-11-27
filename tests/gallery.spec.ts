import { test, expect } from '@playwright/test';

// Independent source of truth: the seeded works' order and grid spans.
const expected = [
  { title: 'Fresh Breezer', width: 4, height: 3 },
  { title: 'HANDS', width: 2, height: 2 },
  { title: 'SHELL', width: 2, height: 3 },
  { title: 'CRESTA', width: 3, height: 2 },
  { title: 'iPhone Disintegration', width: 1, height: 2 },
];

test('gallery lists the current works in order', async ({ page }) => {
  await page.goto('./');
  const items = page.locator('[data-work]');
  await expect(items).toHaveCount(expected.length);
  const titles = await items.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  expect(titles).toEqual(expected.map((e) => e.title));
  const positions = await items.evaluateAll((links) =>
    links.map((link) => {
      const { top, left } = link.getBoundingClientRect();
      return { top, left };
    }),
  );
  expect(positions).toEqual([...positions].sort((a, b) => a.top - b.top || a.left - b.left));
});

test('grid spans follow each work width and height', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./');
  const spans = await page.locator('.container > div').evaluateAll((tiles) =>
    tiles.map((tile) => {
      const { gridColumnStart, gridRowStart } = getComputedStyle(tile);
      return [gridColumnStart, gridRowStart];
    }),
  );
  expect(spans).toEqual(expected.map(({ width, height }) => [`span ${width}`, `span ${height}`]));
});

test('mobile collapses to a single column', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./');
  const lefts = await page.locator('[data-work]').evaluateAll((els) =>
    els.map((e) => Math.round(e.getBoundingClientRect().left)),
  );
  expect(new Set(lefts).size).toBe(1);
});

test('titles are revealed on hover and focus', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./');
  const first = page.locator('[data-work]').first();
  const title = first.locator('.title');
  const titleText = title.locator('.title-text');
  await expect(title).toHaveCSS('opacity', '0');
  await expect(titleText).toHaveCSS('background-size', '0% 100%');
  await first.hover();
  await expect(title).toHaveCSS('opacity', '1');
  await expect(titleText).toHaveCSS('background-size', '100% 100%');
  await page.mouse.move(0, 0);
  await expect(title).toHaveCSS('opacity', '0');
  await expect(titleText).toHaveCSS('background-size', '0% 100%');
  await page.getByRole('link', { name: 'CV', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await expect(title).toHaveCSS('opacity', '1');
  await expect(titleText).toHaveCSS('background-size', '100% 100%');
});

test('the highlight clears when the pointer leaves a mouse-focused tile', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./');
  const first = page.locator('[data-work]').first();
  const title = first.locator('.title');
  await first.hover();
  await expect(title).toHaveCSS('opacity', '1');

  // Release outside the tile to leave the link focused without following it.
  await page.mouse.down();
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await expect(first).toBeFocused();
  await expect(title).toHaveCSS('opacity', '0');
});

test('titles are visible on touch devices', async ({ browser }) => {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 800 }, baseURL: test.info().project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('./');
  await expect(page.locator('[data-work] .title').first()).toHaveCSS('opacity', '1');
  await expect(page.locator('[data-work] .title-text').first()).toHaveCSS('background-size', '100% 100%');
  await ctx.close();
});

test('clicking a cover navigates to the work detail URL', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'SHELL' }).click();
  await expect(page).toHaveURL(/\/work\/work-03\/?$/);
});
