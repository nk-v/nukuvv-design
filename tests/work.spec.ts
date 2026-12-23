import { chromium, test, expect } from '@playwright/test';

test('the Showreel title starts the work description', async ({ page }) => {
  await page.goto('./work/showreel');
  await expect(page.getByRole('banner').getByRole('heading')).toHaveCount(0);
  const details = page.getByRole('article', { name: 'Showreel' }).locator('.details');
  const title = details.getByRole('heading', { level: 1, name: 'Showreel' });
  const description = details.locator('h1 + .description');
  await expect(title).toBeVisible();
  await expect(title).toHaveCSS('font-weight', '500');
  await expect(description).toBeVisible();

  for (const [width, fontSize] of [[390, '28px'], [1280, '36px']] as const) {
    await page.setViewportSize({ width, height: 800 });
    await expect(title).toHaveCSS('font-size', fontSize);
    const gap = await description.evaluate((element) =>
      element.getBoundingClientRect().top -
      element.previousElementSibling!.getBoundingClientRect().bottom,
    );
    expect(gap).toBeCloseTo(20);
  }
});

test('gallery click-through opens the matching detail page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./');
  const galleryGrid = (await page.locator('main .grid').boundingBox())!;
  const galleryHeader = (await page.getByRole('banner').boundingBox())!;
  const hands = page.getByRole('link', { name: 'HANDS' });
  await expect(hands).toHaveAttribute('href', /\/work\/hands\/$/);
  await hands.click();
  await expect(page).toHaveURL(/\/work\/hands\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('HANDS');
  const leadMedia = page.locator('[data-media]').first();
  await expect(leadMedia).toHaveCSS('display', 'block');
  const media = (await leadMedia.boundingBox())!;
  const workHeader = (await page.getByRole('banner').boundingBox())!;
  expect(workHeader.height).toBeCloseTo(galleryHeader.height);
  expect(media.y).toBeCloseTo(galleryGrid.y);
  expect(media.y - workHeader.y - workHeader.height)
    .toBeCloseTo(galleryGrid.y - galleryHeader.y - galleryHeader.height);
});

test('a mobile work page opens before its video starts downloading', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const poster = page.waitForRequest('**/_astro/poster.*.webp');
  const video = page.waitForRequest('**/_astro/showreel.*.mp4');
  let videoRequested = false;
  void video.then(() => { videoRequested = true; }, () => {});
  let releasePoster!: () => void;
  const posterGate = new Promise<void>((resolve) => { releasePoster = resolve; });
  await page.route('**/_astro/poster.*.webp', async (route) => {
    await posterGate;
    await route.continue();
  });

  try {
    await page.goto('work/showreel/', { waitUntil: 'domcontentloaded' });
    await poster;
    await expect(page.getByRole('heading', { name: 'Showreel' })).toBeVisible();
    await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0);
    expect(videoRequested).toBe(false);
  } finally {
    releasePoster();
  }

  await video;
  const player = page.locator('video[data-media]');
  await expect.poll(() => player.evaluate((element: HTMLVideoElement) => element.currentTime))
    .toBeGreaterThan(0);
});

test('a reader can open CV contacts from the end of a mobile work page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const work of ['dragon-vfx', 'cresta', 'random']) {
    await page.goto(`work/${work}`);
    const links = page.getByRole('article').getByRole('link');
    const contact = links.last();
    await expect(contact).toHaveAccessibleName('Contact');
    await contact.click();
    await expect(page).toHaveURL(/\/cv\/?#contact$/);
    await expect(page.getByRole('heading', { name: 'Contact', exact: true })).toBeInViewport();
  }
});

test('video details and mobile image details stack at full width', async ({ page }) => {
  for (const width of [1000, 390]) {
    await page.setViewportSize({ width, height: 800 });
    for (const work of width === 390 ? ['fresh-breezer', 'cresta'] : ['fresh-breezer']) {
      await page.goto(`work/${work}`);
      const gutter = width <= 420 ? 16 : 24;
      const heading = page.locator('.details').getByRole('heading', { level: 1 });
      const title = (await heading.boundingBox())!;
      const lead = width >= 768 ? '.video-row' : '[data-media]';
      const firstMedia = (await page.locator(lead).first().boundingBox())!;
      const lastMedia = (await page.locator('[data-media]').last().boundingBox())!;
      const details = page.getByRole('link', { name: /instagram/i });
      const link = (await details.boundingBox())!;

      expect(firstMedia.y + firstMedia.height).toBeLessThanOrEqual(801);
      expect(lastMedia.y + lastMedia.height).toBeLessThan(title.y);
      expect(title.y + title.height).toBeLessThan(link.y);
      expect(firstMedia.width).toBeCloseTo(width - 2 * gutter);
      expect(firstMedia.x).toBeCloseTo(gutter);
      expect(title.x).toBeCloseTo(firstMedia.x);
      expect(link.x).toBeCloseTo(firstMedia.x);
      await expect(details).toHaveCSS('text-align', 'left');
    }
  }
});

test('image galleries scroll horizontally on desktop and tablet and stack on mobile', async ({ page }) => {
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 800 });
    for (const work of ['cloths', 'random', 'reds', 'cresta']) {
      await page.goto(`work/${work}`);
      const gallery = page.getByRole('region', { name: /image gallery/ });
      const images = gallery.locator('img[data-media]');
      const first = (await images.first().boundingBox())!;
      const second = (await images.nth(1).boundingBox())!;

      if (width >= 768) {
        expect(second.y).toBeCloseTo(first.y);
        expect(second.x - first.x - first.width).toBeCloseTo(4);
        if (work !== 'cresta' || width === 768) {
          await gallery.focus();
          await page.keyboard.press('ArrowRight');
          await expect.poll(() => gallery.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
        } else {
          const row = (await gallery.boundingBox())!;
          expect(first.x).toBeCloseTo(row.x);
          expect(second.x + second.width).toBeCloseTo(row.x + row.width, 0);
          expect(first.width / first.height).toBeCloseTo(4 / 5);
          expect(second.width / second.height).toBeCloseTo(4 / 5);
          await expect(gallery).toHaveJSProperty('scrollWidth', row.width);
        }
      } else {
        expect(second.x).toBeCloseTo(first.x);
        expect(second.y).toBeGreaterThan(first.y + first.height);
        expect(await gallery.evaluate((element) => element.scrollWidth)).toBe(
          await gallery.evaluate((element) => element.clientWidth),
        );
      }
    }
  }
});

test('Fresh Breezer uses the full video as its detail media', async ({ page }) => {
  await page.setViewportSize({ width: 1025, height: 600 });
  await page.goto('work/fresh-breezer');
  const media = page.locator('[data-media]');
  await expect(media).toHaveCount(1);
  const video = page.locator('video[data-media]');
  await expect(video).toHaveAttribute('src', /\/_astro\/fresh-breezer-full\..+\.mp4$/);
  await expect(video).toHaveAttribute('poster', /\/_astro\/preview\./);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true);

  const player = (await video.boundingBox())!;
  expect(player.width / player.height).toBeCloseTo(2 / 3);
  expect(600 - player.y - player.height).toBeCloseTo(24, 0);
  await expect(video).toHaveCSS('background-color', 'rgb(0, 0, 0)');

  const stills = page.locator('.side-still');
  await expect(stills).toHaveCount(2);
  const [left, right] = await Promise.all([0, 1].map(async (index) => {
    const still = stills.nth(index);
    await expect.poll(() => still.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    return (await still.boundingBox())!;
  }));
  expect(left.height).toBeCloseTo(player.height);
  expect(right.height).toBeCloseTo(player.height);
  expect(left.width).toBeCloseTo(right.width, 1);
  const leftGap = player.x - (left.x + left.width);
  const rightGap = right.x - (player.x + player.width);
  expect(leftGap).toBeGreaterThan(0);
  expect(rightGap).toBeCloseTo(leftGap);

  for (const width of [1024, 768]) {
    await page.setViewportSize({ width, height: 600 });
    await expect(stills.first()).toBeHidden();
    await expect(stills.last()).toBeVisible();
    await expect(async () => {
      const row = (await page.locator('.video-row').boundingBox())!;
      const tabletPlayer = (await video.boundingBox())!;
      const tabletRight = (await stills.last().boundingBox())!;
      expect(tabletPlayer.x).toBeCloseTo(row.x);
      expect(tabletRight.y).toBeCloseTo(tabletPlayer.y);
      expect(tabletRight.x - (tabletPlayer.x + tabletPlayer.width)).toBeCloseTo(rightGap);
      expect(tabletRight.x + tabletRight.width).toBeCloseTo(row.x + row.width);
    }).toPass({ timeout: 5000 });
  }

  for (const width of [767, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(video).toHaveCSS('object-fit', 'contain');
    const mobilePlayer = (await video.boundingBox())!;
    const mobileLeft = (await stills.first().boundingBox())!;
    const mobileRight = (await stills.last().boundingBox())!;
    const details = (await page.locator('.details').boundingBox())!;
    expect(mobileLeft.y).toBeGreaterThan(mobilePlayer.y + mobilePlayer.height);
    expect(mobileRight.y).toBeGreaterThan(mobileLeft.y + mobileLeft.height);
    expect(details.y).toBeGreaterThan(mobileRight.y + mobileRight.height);
    for (const still of [mobileLeft, mobileRight]) {
      expect(still.x).toBeCloseTo(mobilePlayer.x);
      expect(still.width).toBeCloseTo(mobilePlayer.width);
    }
  }
});

for (const [policy, muted] of [
  ['no-user-gesture-required', false],
  ['user-gesture-required', true],
] as const) {
  test(`video work autoplay with ${policy}`, async ({ baseURL }) => {
    const browser = await chromium.launch({ args: [`--autoplay-policy=${policy}`] });
    try {
      const page = await browser.newPage({ baseURL });
      let playbackStarted = false;
      await page.exposeFunction('reportPlayback', () => { playbackStarted = true; });
      await page.addInitScript(() => {
        document.addEventListener('playing', () => {
          void (window as Window & { reportPlayback: () => Promise<void> }).reportPlayback();
        }, { capture: true, once: true });
      });
      for (const work of ['dragon-vfx', 'fresh-breezer', 'hands', 'in-verse', 'iphone-disintegration', 'meta-verse', 'showreel']) {
        await test.step(work, async () => {
          playbackStarted = false;
          await page.goto(`work/${work}`);
          // Wait without evaluating in the page, which can grant user activation in Chromium.
          await expect.poll(() => playbackStarted).toBe(true);
          const video = page.locator('video[data-media]');
          await expect(video).toHaveJSProperty('defaultMuted', false);
          // Meta Verse has no audio track, so autoplay policy may treat it differently.
          if (work !== 'meta-verse' || !muted) await expect(video).toHaveJSProperty('muted', muted);
          await expect(video).toHaveJSProperty('controls', true);
        });
      }
    } finally {
      await browser.close();
    }
  });
}

test('reduced motion keeps work videos paused until the visitor plays them', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const work of ['showreel', 'meta-verse']) {
    await page.goto(`work/${work}`);
    const video = page.locator('video[data-media]');
    await expect(video).toHaveAttribute('poster', /\/_astro\/.+/);
    await expect(video).toHaveJSProperty('controls', true);
    const initialPlayback = await video.evaluate((element: HTMLVideoElement) =>
      new Promise((resolve) => {
        // Sample after the player has been observed in the viewport.
        const observer = new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          resolve({ paused: element.paused, time: element.currentTime });
        });
        observer.observe(element);
      }),
    );
    expect(initialPlayback).toEqual({ paused: true, time: 0 });
    await video.evaluate((element: HTMLVideoElement) => element.play());
    await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime))
      .toBeGreaterThan(0);
  }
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

test('HANDS uses its original stills around the inline video', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto('work/hands');
  const sideStills = page.locator('.side-still');
  await expect(sideStills).toHaveCount(2);
  await expect(sideStills.first()).toHaveAttribute('src', /\/_astro\/03-rotated\./);
  await expect(sideStills.last()).toHaveAttribute('src', /\/_astro\/01\./);
  await expect(page.locator('.description img')).toHaveCount(0);

  const video = page.locator('video[data-media]');
  await expect(video).toHaveJSProperty('loop', true);
  await expect(video).toHaveJSProperty('playsInline', true);
  await video.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true);
});

test('video controls are enabled before interaction and videos pause when off-screen', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 450 });
  await page.goto('work/iphone-disintegration');
  const video = page.locator('video[data-media]');
  await video.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
  await expect(video).toHaveJSProperty('controls', true);
  await page.addStyleTag({ content: 'body { padding-bottom: 100vh; }' });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test('the media stacks show all of their self-hosted images in order', async ({ page }) => {
  for (const [work, count] of [['cresta', 2], ['cloths', 10], ['random', 9], ['reds', 4]] as const) {
    await page.goto(`work/${work}`);
    const images = page.locator('img[data-media]');
    await expect(images).toHaveCount(count);
    for (let index = 0; index < count; index++) {
      const image = images.nth(index);
      const filename = work === 'reds' && index === 0 ? 'preview' : String(index + 1).padStart(2, '0');
      await expect(image).toHaveAttribute('src', new RegExp(`/_astro/${filename}\\.`));
      await expect(image).toHaveAttribute('loading', index === 0 ? 'eager' : 'lazy');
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
    const link = page.getByRole('link', { name: /instagram/i });
    await expect(link).toHaveAttribute('href', `https://www.instagram.com/p/${id}/${suffix}`);
    await expect(link).toHaveCSS('background-size', '100% 1px');
    const description = page.locator('.description, .description-summary');
    await expect(link).toHaveCSS('font-size', await description.evaluate((element) => getComputedStyle(element).fontSize));
  }
});

test('open graph tags are present per work', async ({ page }) => {
  await page.goto('work/cloths');
  await expect(page).toHaveTitle('CLOTHS — NUKUVV');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'CLOTHS — NUKUVV');
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:\/\/.+/);
});

test('legacy Cloths URLs redirect to its detail page', async ({ page }) => {
  for (const slug of ['shell', 'work-03']) {
    await page.goto(`work/${slug}`);
    await expect(page).toHaveURL(/\/work\/cloths\/?$/);
  }
});
