import { test, expect } from '@playwright/test';

test('the first work starts beside the showreel on desktop and below it on mobile', async ({ page }) => {
  await page.goto('./');
  const gallery = page.locator('.gallery');
  const showreel = gallery.getByRole('link', { name: 'Showreel', exact: true });
  await expect(showreel.locator('img')).toBeVisible();
  await expect(showreel.locator('video')).toHaveCount(0);
  const columns = gallery.locator('.column');
  const columnLocators = await columns.all();
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const galleryBox = (await gallery.boundingBox())!;
    const videoBox = (await showreel.boundingBox())!;
    const [first, second, third] = await Promise.all(
      columnLocators.map(async (column) => (await column.boundingBox())!),
    );
    expect(videoBox.x).toBeCloseTo(galleryBox.x);
    expect(videoBox.y).toBeCloseTo(galleryBox.y);
    expect(videoBox.x + videoBox.width).toBeCloseTo(third.x + third.width);
    expect(second.y).toBeCloseTo(videoBox.y + videoBox.height + 8);
    expect(third.y).toBeCloseTo(second.y);
    if (width === 1280) {
      expect(first.x).toBeCloseTo(videoBox.x + videoBox.width + 8);
      expect(first.y).toBeCloseTo(videoBox.y);
      expect(second.x).toBeCloseTo(videoBox.x);
    } else {
      expect(first.x).toBeCloseTo(videoBox.x);
      expect(first.y).toBeCloseTo(second.y);
    }
  }
  await showreel.click();
  await expect(page).toHaveURL(/\/work\/showreel\/?$/);
  await expect(page.getByRole('heading', { name: 'Showreel' })).toBeVisible();
  const player = page.locator('video[data-media]');
  await player.focus();
  await expect(player).toHaveJSProperty('controls', true);
  await expect.poll(() => player.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
});

test('gallery distributes works across columns from left to right', async ({ page }) => {
  await page.goto('./');
  const titlesByColumn = await page.locator('.gallery > .column').evaluateAll((columns) =>
    columns.map((column) => Array.from(
      column.querySelectorAll('[data-work]'),
      (link) => link.getAttribute('aria-label'),
    )),
  );
  expect(titlesByColumn).toEqual([
    ['FRESH BREEZER', 'CRESTA', 'IN VERSE'],
    ['HANDS', 'CLOTHS', 'META VERSE'],
    ['iPhone Disintegration', 'RANDOM', 'REDS'],
  ]);
});

test('Fresh Breezer loads and plays its preview only when visible', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 70 });
  await page.goto('./');
  const card = page.getByRole('link', { name: 'FRESH BREEZER' });
  const video = card.locator('video');

  await expect(video).not.toHaveAttribute('src');
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(video).toHaveAttribute('src', /\/fresh-breezer-preview(?:\.[\w-]+)?\.mp4$/);
  await expect(video).toHaveJSProperty('muted', true);
  await expect(video).toHaveJSProperty('loop', true);
  await expect(video).toHaveJSProperty('playsInline', true);
  await expect.poll(() => video.evaluate((element) => element.currentTime)).toBeGreaterThan(0);
  await expect(video).toHaveAttribute('data-playing', '');
  await expect(card).not.toBeFocused();

  await page.setViewportSize({ width: 1280, height: 70 });
  await expect(video).toHaveJSProperty('paused', true);
  await expect(video).not.toHaveAttribute('data-playing');
});

test('Fresh Breezer shows its cover with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const card = page.getByRole('link', { name: 'FRESH BREEZER' });
  await expect(card.locator('img')).toBeVisible();
  await expect(card.locator('video')).not.toHaveAttribute('src');
});

test('cover aspect ratios hold as the column widths change', async ({ page }) => {
  await page.goto('./');
  const ratios = await page.locator('[data-work]').evaluateAll((tiles) =>
    tiles.map((tile) => getComputedStyle(tile).aspectRatio),
  );
  expect(ratios).toHaveLength(10);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const boxes = await page.locator('[data-work] img').evaluateAll((covers) =>
      covers.map((cover) => {
        const { width, height } = cover.getBoundingClientRect();
        return { width, height };
      }),
    );
    expect(boxes).toHaveLength(ratios.length);
    for (const [index, box] of boxes.entries()) {
      const [ratioWidth, ratioHeight] = ratios[index].split('/').map(Number);
      if (index > 0) expect(Math.abs(box.width - boxes[1].width)).toBeLessThan(1);
      expect(box.width / box.height).toBeCloseTo(ratioWidth / ratioHeight);
    }
  }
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
  await first.focus();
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
  await page.getByRole('link', { name: 'CLOTHS' }).click();
  await expect(page).toHaveURL(/\/work\/cloths\/?$/);
});
