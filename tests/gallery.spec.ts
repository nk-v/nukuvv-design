import { test, expect } from '@playwright/test';

// Independent source of truth: the seeded works' order and grid spans.
const expected = [
  { title: 'Work 01', width: 5, height: 3 },
  { title: 'Work 02', width: 1, height: 1 },
  { title: 'Work 03', width: 2, height: 1 },
  { title: 'Work 04', width: 1, height: 2 },
  { title: 'Work 05', width: 1, height: 1 },
  { title: 'Work 06', width: 2, height: 1 },
  { title: 'Work 07', width: 1, height: 2 },
];

test('gallery lists all 7 works in order', async ({ page }) => {
  await page.goto('./');
  const items = page.locator('[data-work]');
  await expect(items).toHaveCount(7);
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
  await expect(title).toHaveCSS('opacity', '0');
  await first.hover();
  await expect(title).toHaveCSS('opacity', '1');
  await page.mouse.move(0, 0);
  await first.focus();
  await expect(title).toHaveCSS('opacity', '1');
});

test('titles are visible on touch devices', async ({ browser }) => {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 800 }, baseURL: test.info().project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('./');
  await expect(page.locator('[data-work] .title').first()).toHaveCSS('opacity', '1');
  await ctx.close();
});

test('clicking a cover navigates to the work detail URL', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Work 03' }).click();
  await expect(page).toHaveURL(/\/work\/work-03\/?$/);
});
