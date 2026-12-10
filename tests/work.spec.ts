import { test, expect } from '@playwright/test';

test('gallery click-through opens the matching detail page', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'HANDS' }).click();
  await expect(page).toHaveURL(/\/work\/hands\/?$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('HANDS');
});

test('Hands uses a wider media column and other works use the 50% default', async ({ page }) => {
  for (const width of [1000, 390]) {
    await page.setViewportSize({ width, height: 800 });
    for (const work of ['fresh-breezer', 'hands', 'cloths', 'cresta', 'iphone-disintegration']) {
      await page.goto(`work/${work}`);
      const media = (await page.locator('[data-media]').first().boundingBox())!;
      const heading = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
      expect(media.width / (media.width + heading.width)).toBeCloseTo(work === 'hands' ? 0.6 : 0.5);
      expect(heading.x).toBeGreaterThan(media.x + media.width);
      expect(heading.y).toBeCloseTo(media.y);
      expect(heading.x + heading.width).toBeLessThan(width);
    }
  }
});

test('Fresh Breezer uses the full video as its detail media', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await page.goto('work/fresh-breezer');
  const media = page.locator('[data-media]');
  await expect(media).toHaveCount(1);
  const video = page.locator('video[data-media]');
  await expect(video).toHaveAttribute('src', /\/_astro\/fresh-breezer-full\..+\.mp4$/);
  await expect(video).toHaveAttribute('poster', /\/_astro\/preview\./);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true);

  const player = (await video.boundingBox())!;
  expect(player.width).toBeGreaterThan(350);
  expect(player.width / player.height).toBeCloseTo(720 / 1280);
});

test('full videos are the first media item on their detail pages', async ({ page }) => {
  for (const [work, filename] of [
    ['hands', 'hands-full'],
    ['iphone-disintegration', 'iphone-dis-full'],
    ['in-verse', 'in-verse-full'],
    ['meta-verse', 'meta-verse-full'],
  ]) {
    await page.goto(`work/${work}`);
    const first = page.locator('[data-media]').first();
    await expect(first).toHaveJSProperty('tagName', 'VIDEO');
    await expect(first).toHaveAttribute('src', new RegExp(`/_astro/${filename}\\..+\\.mp4$`));
    await expect(first).toHaveAttribute('poster', /\/_astro\/.+/);
    await expect.poll(() => first.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
  }
});

test('media fills the left column in listed order and the video plays inline', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto('work/hands');
  const media = page.locator('[data-media]');
  expect(await media.evaluateAll((els) => els.map((e) => e.tagName))).toEqual(['VIDEO', 'IMG', 'IMG', 'IMG']);
  const boxes = await media.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()));
  for (let i = 1; i < boxes.length; i++) {
    expect(boxes[i].width).toBeCloseTo(boxes[0].width);
    expect(boxes[i].left).toBeCloseTo(boxes[0].left);
    expect(boxes[i].top).toBeGreaterThanOrEqual(boxes[i - 1].bottom);
  }

  const video = page.locator('video[data-media]');
  await expect(video).toHaveJSProperty('muted', true);
  await expect(video).toHaveJSProperty('loop', true);
  await expect(video).toHaveJSProperty('playsInline', true);
  await video.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true);
});

test('video controls appear on hover and videos pause when off-screen', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 450 });
  await page.goto('work/hands');
  const video = page.locator('video[data-media]');
  await video.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
  await video.hover();
  await expect(video).toHaveJSProperty('controls', true);
  await page.mouse.move(0, 0);
  await expect(video).toHaveJSProperty('controls', false);

  await video.focus();
  await expect(video).toHaveJSProperty('controls', true);
  await video.blur();
  await expect(video).toHaveJSProperty('controls', false);

  await video.dispatchEvent('touchstart');
  await expect(video).toHaveJSProperty('controls', true);
  await page.locator('h1').dispatchEvent('touchstart', { bubbles: true });
  await expect(video).toHaveJSProperty('controls', false);
  await page.locator('img[data-media]').last().scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test('the carousels show all of their self-hosted images in order', async ({ page }) => {
  for (const [work, count] of [['hands', 3], ['cresta', 2], ['cloths', 10], ['random', 9], ['reds', 4]] as const) {
    await page.goto(`work/${work}`);
    const images = page.locator('img[data-media]');
    await expect(images).toHaveCount(count);
    for (let index = 0; index < count; index++) {
      const image = images.nth(index);
      const filename = work === 'reds' && index === 0 ? 'preview' : String(index + 1).padStart(2, '0');
      await expect(image).toHaveAttribute('src', new RegExp(`/_astro/${filename}\\.`));
      await expect(image).toHaveAttribute('loading', 'lazy');
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
  }
});

test('works with Instagram URLs link back to the original post', async ({ page }) => {
  const posts = [
    ['fresh-breezer', 'CzRC3hPNU53'],
    ['hands', 'DT71tvkgnZv', '?img_index=1'],
    ['cloths', 'CyX6H4Jt4Q4'],
    ['cresta', 'DKffCpdt5nA', '?img_index=1'],
    ['iphone-disintegration', 'DM_Bt3rt_W3'],
  ];
  for (const [slug, id, suffix = ''] of posts) {
    await page.goto(`work/${slug}`);
    await expect(page.getByRole('link', { name: /instagram/i })).toHaveAttribute('href', `https://www.instagram.com/p/${id}/${suffix}`);
  }
});

test('next/back links move between works and are absent at the ends', async ({ page }) => {
  await page.goto('work/cloths');
  await page.getByRole('link', { name: /next/i }).click();
  await expect(page).toHaveURL(/\/work\/random\/?$/);
  await page.getByRole('link', { name: /back/i }).click();
  await expect(page).toHaveURL(/\/work\/cloths\/?$/);

  await page.goto('work/showreel');
  await expect(page.getByRole('link', { name: /back/i })).toHaveCount(0);
  await page.getByRole('link', { name: /next/i }).click();
  await expect(page).toHaveURL(/\/work\/fresh-breezer\/?$/);
  await page.getByRole('link', { name: /back/i }).click();
  await expect(page).toHaveURL(/\/work\/showreel\/?$/);
  await page.goto('work/reds');
  await expect(page.getByRole('link', { name: /next/i })).toHaveCount(0);
});

test('open graph tags are present per work', async ({ page }) => {
  await page.goto('work/cloths');
  await expect(page).toHaveTitle('CLOTHS — NUKUVV DESIGN');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'CLOTHS — NUKUVV DESIGN');
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:\/\/.+/);
});

test('legacy Cloths URLs redirect to its detail page', async ({ page }) => {
  for (const slug of ['shell', 'work-03']) {
    await page.goto(`work/${slug}`);
    await expect(page).toHaveURL(/\/work\/cloths\/?$/);
  }
});
