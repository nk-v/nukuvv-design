import { test, expect } from '@playwright/test';

// Independent source of truth: the seeded works' order and sizes.
const expected = [
  { title: 'Work 01', size: 'large' },
  { title: 'Work 02', size: 'small' },
  { title: 'Work 03', size: 'wide' },
  { title: 'Work 04', size: 'tall' },
  { title: 'Work 05', size: 'small' },
  { title: 'Work 06', size: 'wide' },
  { title: 'Work 07', size: 'tall' },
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

test('grid spans follow each work size', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./');
  const dims = await page.locator('[data-work]').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { size: e.getAttribute('data-size'), w: r.width, h: r.height };
    }),
  );
  const by = (s: string) => dims.find((d) => d.size === s)!;
  expect(dims.map((d) => d.size)).toEqual(expected.map((e) => e.size));
  const small = by('small');
  expect(by('wide').w).toBeGreaterThan(small.w * 1.5);
  expect(by('tall').h).toBeGreaterThan(small.h * 1.5);
  expect(by('large').w).toBeGreaterThan(small.w * 1.5);
  expect(by('large').h).toBeGreaterThan(small.h * 1.5);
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
