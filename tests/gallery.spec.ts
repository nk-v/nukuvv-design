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
  for (const width of [1280, 830, 640, 460, 360]) {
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

test('on phones the lead fills the row and neighboring covers share space when they fit', async ({ page }) => {
  await page.setViewportSize({ width: 460, height: 800 });
  await page.goto('./');
  const gallery = page.getByRole('list');
  const readLayout = () => gallery.evaluate((list) => {
    const { left, right } = list.getBoundingClientRect();
    const covers = Array.from(list.querySelectorAll('img'), (img) => {
      const { top, left, right, width } = img.getBoundingClientRect();
      return { top, left, right, width };
    });
    return {
      leadFillsRow: Math.abs(covers[0].left - left) < 1 && Math.abs(covers[0].right - right) < 1,
      secondRowCount: covers.filter((cover) => Math.abs(cover.top - covers[1].top) < 1).length,
      secondWiderThanThird: covers[1].width > covers[2].width * 1.15,
      inOrder: covers.every((cover, index) => {
        const previous = covers[index - 1];
        return !previous || cover.top > previous.top || (cover.top === previous.top && cover.left > previous.left);
      }),
      fits: document.documentElement.scrollWidth <= document.documentElement.clientWidth
        && covers.every((cover) => cover.left >= left - 1 && cover.right <= right + 1),
    };
  });

  await expect.poll(readLayout).toEqual({
    leadFillsRow: true,
    secondRowCount: 3,
    secondWiderThanThird: true,
    inOrder: true,
    fits: true,
  });

  await page.setViewportSize({ width: 360, height: 800 });
  await expect.poll(readLayout).toEqual({
    leadFillsRow: true,
    secondRowCount: 2,
    secondWiderThanThird: true,
    inOrder: true,
    fits: true,
  });
});

test('tablet covers narrow together before wrapping as the gallery shrinks', async ({ page }) => {
  await page.setViewportSize({ width: 830, height: 800 });
  await page.goto('./');
  const gallery = page.getByRole('list');
  const readOpening = () => gallery.evaluate((list) => {
    const [lead, next] = Array.from(list.querySelectorAll('img'), (img) => img.getBoundingClientRect());
    return {
      leadWidth: lead.width,
      nextWidth: next.width,
      aligned: Math.abs(lead.top - next.top) < 1,
      fillsRow: Math.abs(next.right - list.getBoundingClientRect().right) < 1,
      wrapped: next.top > lead.bottom && Math.abs(next.left - lead.left) < 1,
    };
  });

  await expect.poll(readOpening).toMatchObject({ aligned: true, fillsRow: true });
  const opening = await readOpening();

  await page.setViewportSize({ width: 760, height: 800 });
  await expect.poll(async () => {
    const smaller = await readOpening();
    return smaller.aligned && smaller.fillsRow
      && smaller.leadWidth < opening.leadWidth && smaller.nextWidth < opening.nextWidth;
  }).toBe(true);

  await page.setViewportSize({ width: 640, height: 800 });
  await expect.poll(readOpening).toMatchObject({ aligned: false, wrapped: true });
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
