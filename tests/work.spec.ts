import { test, expect, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

async function openWorkWithVideo(page: Page) {
  await page.route('**/video-test.webm', (route) =>
    route.fulfill({
      path: fileURLToPath(new URL('./fixtures/video.webm', import.meta.url)),
      contentType: 'video/webm',
    }),
  );
  await page.route('**/work/work-02*', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /(<div class="stack"[^>]*>[\s\S]*?)(<\/div>)/,
      '$1<video data-media controls tabindex="0" muted loop playsinline preload="none" width="640" height="360" src="./video-test.webm"></video>$2',
    );
    await route.fulfill({ response, body });
  });
  await page.goto('work/work-02');
}

test('gallery click-through opens the matching detail page', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Work 02' }).click();
  await expect(page).toHaveURL(/\/work\/work-02\/?$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Work 02');
});

test('media is stacked full width in listed order and the video plays inline', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await openWorkWithVideo(page);
  const media = page.locator('[data-media]');
  expect(await media.evaluateAll((els) => els.map((e) => e.tagName))).toEqual(['IMG', 'IMG', 'IMG', 'VIDEO']);
  const boxes = await media.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()));
  expect(boxes[0].width).toBeGreaterThan(900);
  expect(boxes[1].width).toBeGreaterThan(900);
  expect(boxes[1].top).toBeGreaterThanOrEqual(boxes[0].bottom - 1);
  expect(boxes[3].top).toBeGreaterThanOrEqual(boxes[2].bottom - 1);

  const video = page.locator('video[data-media]');
  await expect(video).toHaveJSProperty('muted', true);
  await expect(video).toHaveJSProperty('loop', true);
  await expect(video).toHaveJSProperty('playsInline', true);
  await video.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true);
});

test('video controls appear on hover and videos pause when off-screen', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await openWorkWithVideo(page);
  const video = page.locator('video[data-media]');
  await video.scrollIntoViewIfNeeded();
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
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('h1').scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test('the two carousels show all of their self-hosted images in order', async ({ page }) => {
  for (const [work, count] of [['02', 3], ['04', 2]] as const) {
    await page.goto(`work/work-${work}`);
    const images = page.locator('img[data-media]');
    await expect(images).toHaveCount(count);
    for (let index = 0; index < count; index++) {
      const image = images.nth(index);
      await expect(image).toHaveAttribute('src', new RegExp(`/_astro/0${index + 1}\\.`));
      await expect(image).toHaveAttribute('loading', 'lazy');
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
  }
});

test('every work links back to its original Instagram post', async ({ page }) => {
  const posts = ['CzRC3hPNU53', 'DT71tvkgnZv', 'CyX6H4Jt4Q4', 'DKffCpdt5nA', 'DM_Bt3rt_W3', 'Cztuu-QNIA2', 'Cx2Ja_XNNnB'];
  for (const [i, id] of posts.entries()) {
    await page.goto(`work/work-0${i + 1}`);
    const suffix = i === 1 || i === 3 ? '?img_index=1' : '';
    await expect(page.getByRole('link', { name: /instagram/i })).toHaveAttribute('href', `https://www.instagram.com/p/${id}/${suffix}`);
  }
});

test('next/back links move between works and are absent at the ends', async ({ page }) => {
  await page.goto('work/work-03');
  await page.getByRole('link', { name: /next/i }).click();
  await expect(page).toHaveURL(/\/work\/work-04\/?$/);
  await page.getByRole('link', { name: /back/i }).click();
  await expect(page).toHaveURL(/\/work\/work-03\/?$/);

  await page.goto('work/work-01');
  await expect(page.getByRole('link', { name: /back/i })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /next/i })).toHaveCount(1);
  await page.goto('work/work-07');
  await expect(page.getByRole('link', { name: /next/i })).toHaveCount(0);
});

test('open graph tags are present per work', async ({ page }) => {
  await page.goto('work/work-03');
  await expect(page).toHaveTitle('Work 03 — NUKUVV DESIGN');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Work 03 — NUKUVV DESIGN');
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:\/\/.+/);
});
