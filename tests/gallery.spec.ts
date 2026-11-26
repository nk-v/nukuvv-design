import { test, expect } from '@playwright/test';

const expected = [
  { title: 'Work 01', ratio: 1.6 },
  { title: 'Work 02', ratio: 16 / 9 },
  { title: 'Work 03', ratio: 1 },
  { title: 'Work 04', ratio: 0.8 },
  { title: 'Work 05', ratio: 0.8 },
  { title: 'Work 06', ratio: 1 },
  { title: 'Work 07', ratio: 0.8 },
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

test('the desktop opener reaches both gallery gutters with an emphasized first cover', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./');
  const first = (await page.getByRole('link', { name: 'Work 01' }).locator('img').boundingBox())!;
  const second = (await page.getByRole('link', { name: 'Work 02' }).locator('img').boundingBox())!;
  const gallery = (await page.getByRole('list').boundingBox())!;
  expect(Math.abs(first.x - gallery.x)).toBeLessThan(1);
  expect(Math.abs(first.y - second.y)).toBeLessThan(1);
  expect(second.x).toBeGreaterThan(first.x + first.width);
  expect(first.width).toBeGreaterThan(second.width * 1.15);
  expect(Math.abs(second.x + second.width - gallery.x - gallery.width)).toBeLessThan(1);
});

test('each cover holds its crop as the gallery changes width', async ({ page }) => {
  await page.goto('./');
  for (const width of [1280, 830, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const { title, ratio } of expected) {
      const cover = page.getByRole('link', { name: title }).locator('img');
      await expect.poll(async () => {
        const { width, height } = (await cover.boundingBox())!;
        return width / height;
      }).toBeCloseTo(ratio, 2);
      await expect(cover).toHaveCSS('object-fit', 'cover');
    }
  }
});

test('desktop rows align mixed crops at the top and leave space after a sparse final cover', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./');
  const square = (await page.getByRole('link', { name: 'Work 03' }).locator('img').boundingBox())!;
  const portrait = (await page.getByRole('link', { name: 'Work 04' }).locator('img').boundingBox())!;
  const last = (await page.getByRole('link', { name: 'Work 07' }).locator('img').boundingBox())!;
  const gallery = (await page.getByRole('list').boundingBox())!;
  expect(Math.abs(square.y - portrait.y)).toBeLessThan(1);
  expect(portrait.width).toBeGreaterThan(square.width);
  expect(portrait.height).toBeGreaterThan(square.height);
  expect(last.y).toBeGreaterThan(portrait.y + portrait.height);
  expect(last.width).toBeLessThan(gallery.width / 2);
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
  const first = page.getByRole('link', { name: 'Work 01', exact: true });
  const title = first.getByText('Work 01');
  const cvLink = page.getByRole('link', { name: 'CV', exact: true });
  await expect(title).toHaveCSS('opacity', '0');
  await first.hover();
  await expect(title).toHaveCSS('opacity', '1');
  await page.mouse.move(0, 0);
  await expect(title).toHaveCSS('opacity', '0');
  await cvLink.focus();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await expect(title).toHaveCSS('opacity', '1');
});

test.describe('touch gallery', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 800 } });

  test('shows every work title beneath its cover', async ({ page }) => {
    await page.goto('./');

    for (const { title } of expected) {
      const card = page.getByRole('link', { name: title, exact: true });
      const caption = card.getByText(title);
      await expect(caption).toBeVisible();
      await expect(caption).toHaveCSS('opacity', '1');

      const cardBounds = await card.boundingBox();
      const cover = await card.locator('img').boundingBox();
      const captionBounds = await caption.boundingBox();
      expect(captionBounds!.y).toBeGreaterThanOrEqual(cover!.y + cover!.height);
      expect(captionBounds!.y + captionBounds!.height).toBeLessThanOrEqual(cardBounds!.y + cardBounds!.height);
    }
  });
});

test('clicking a cover navigates to the work detail URL', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Work 03' }).click();
  await expect(page).toHaveURL(/\/work\/work-03\/?$/);
});
