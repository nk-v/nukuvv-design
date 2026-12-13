import { test, expect } from '@playwright/test';

test('the name has the same position, size, and weight on Gallery and CV', async ({ page }) => {
  const name = page.getByText('Nikita Vidmanov', { exact: true });
  const nameMetrics = () => name.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const { x, y } = range.getBoundingClientRect();
    const { fontSize, fontWeight } = getComputedStyle(element);
    return { x, y, fontSize, fontWeight };
  });

  for (const width of [320, 485, 820, 1280, 2560]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    const gallery = await nameMetrics();
    await page.goto('./cv');
    const cv = await nameMetrics();
    expect(gallery.x).toBeCloseTo(cv.x, 0);
    expect(gallery.y).toBeCloseTo(cv.y, 0);
    expect(gallery.fontSize).toBe(cv.fontSize);
    expect(gallery.fontWeight).toBe(cv.fontWeight);
  }
});

test('the gallery navigation links directly to the CV contact section', async ({ page }) => {
  for (const width of [3840, 1280, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    const intro = page.locator('.gallery-intro');
    const navigation = page.getByRole('navigation');
    const menu = navigation.getByRole('button', { name: 'Menu' });
    if (width < 768) {
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await expect(navigation.getByRole('link')).toHaveCount(0);
      await menu.press('Enter');
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Tab');
      await expect(navigation.getByRole('link', { name: 'Gallery' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(menu).toBeFocused();
      await expect(navigation.getByRole('link')).toHaveCount(0);
      await menu.click();
      const current = navigation.getByRole('link', { name: 'Gallery' });
      await expect(current).toHaveCSS('background-size', '100% 1.5px');
      await expect(current).toHaveCSS('background-origin', 'content-box');
      const contentHeight = await current.evaluate((link) => {
        const style = getComputedStyle(link);
        return link.getBoundingClientRect().height
          - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      });
      expect(contentHeight).toBeCloseTo(
        await current.evaluate((link) => parseFloat(getComputedStyle(link).lineHeight)),
        1,
      );
      const cv = navigation.getByRole('link', { name: 'CV', exact: true });
      await expect(cv).toHaveCSS('background-size', '0% 1.5px');
      await expect(cv).toHaveCSS('transition-property', 'background-size');
      await cv.hover();
      await expect(cv).toHaveCSS('background-size', '100% 1.5px');
    } else {
      await expect(menu).toBeHidden();
      await expect(navigation.getByRole('link', { name: 'Gallery' }))
        .toHaveCSS('background-size', '100% 2px');
    }
    const contact = navigation.getByRole('link', { name: 'CONTACT', exact: true });
    const cv = navigation.getByRole('link', { name: 'CV', exact: true });
    await expect(navigation.getByRole('link')).toHaveText(['GALLERY', 'CV', 'CONTACT']);
    await expect(intro.getByRole('link', { name: 'CONTACT', exact: true })).toHaveCount(0);
    await expect(contact).toHaveCSS('font-size', await cv.evaluate((link) => getComputedStyle(link).fontSize));
    await expect(contact).toBeInViewport({ ratio: 1 });
    await contact.click();
    await expect(page).toHaveURL(/\/cv\/?#contact$/);
    await expect(page.getByRole('heading', { name: 'Contact', exact: true })).toBeInViewport({ ratio: 1 });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  }
});

test('the gallery opens with the featured projects and gives the Showreel two columns where space permits', async ({ page }) => {
  await page.goto('./');
  const gallery = page.locator('.grid');
  const showreel = gallery.getByRole('link', { name: 'Showreel', exact: true });
  const firstWork = gallery.getByRole('link', { name: 'DRAGON VFX', exact: true });
  const featured = ['Showreel', 'DRAGON VFX', 'FRESH BREEZER', 'HANDS', 'CRESTA'];
  const cards = gallery.getByRole('link');
  for (const [index, title] of featured.entries()) {
    await expect(cards.nth(index)).toHaveAccessibleName(title);
  }
  await expect(showreel.locator('img')).toBeVisible();
  await expect(showreel.locator('video')).toHaveCount(0);

  for (const [width, columns, previewHeight] of [
    [3840, 3, 500], [2560, 3, 500],
    [1280, 3, 500], [1024, 2, 450], [768, 2, 450], [600, 2, 450], [599, 1, 400], [390, 1, 400],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const visualOrder = await cards.evaluateAll((links) => links.map((link) => {
      const { x, y } = link.getBoundingClientRect();
      return { x, y, title: link.getAttribute('aria-label') };
    }).sort((a, b) => a.y - b.y || a.x - b.x).map(({ title }) => title));
    expect(visualOrder.slice(0, featured.length)).toEqual(featured);

    const galleryBox = (await gallery.boundingBox())!;
    const previewBox = (await showreel.locator('img').boundingBox())!;
    const firstWorkBox = (await firstWork.boundingBox())!;
    const columnWidth = (galleryBox.width - (columns - 1) * 8) / columns;
    const span = Math.min(2, columns);

    expect(previewBox.x).toBeCloseTo(galleryBox.x);
    expect(previewBox.y).toBeCloseTo(galleryBox.y);
    expect(previewBox.width).toBeCloseTo(span * columnWidth + (span - 1) * 8, 1);
    expect(previewBox.height).toBe(previewHeight);
    expect(firstWorkBox.width).toBeCloseTo(columnWidth, 1);
    await expect(firstWork.locator('.image')).toHaveCSS('height', `${previewHeight}px`);
    if (columns === 3) {
      expect(firstWorkBox.x).toBeCloseTo(previewBox.x + previewBox.width + 8);
      expect(firstWorkBox.y).toBeCloseTo(previewBox.y);
    } else {
      expect(firstWorkBox.x).toBeCloseTo(galleryBox.x);
      const caption = (await showreel.locator('.title').boundingBox())!;
      expect(caption.y).toBeCloseTo(previewBox.y + previewBox.height);
      expect(firstWorkBox.y).toBeCloseTo(caption.y + caption.height + 16);
      await expect(showreel.locator('.title')).toHaveCSS('opacity', '1');
      await expect(showreel.locator('.title')).toHaveCSS('font-size', width <= 599 ? '20px' : '18px');
    }
  }
  await showreel.click();
  await expect(page).toHaveURL(/\/work\/showreel\/?$/);
  await expect(page.getByRole('heading', { name: 'Showreel' })).toBeVisible();
  const vimeo = page.locator('.details').getByRole('link', { name: 'Watch on Vimeo' });
  await expect(vimeo).toHaveAttribute('href', 'https://vimeo.com/1056833084?share=copy');
  await expect(vimeo).toHaveCSS('background-size', '100% 1px');
  const description = page.locator('.description');
  await expect(vimeo).toHaveCSS('font-size', await description.evaluate((element) => getComputedStyle(element).fontSize));
  const player = page.locator('video[data-media]');
  const linkBox = (await vimeo.boundingBox())!;
  const descriptionBox = (await description.boundingBox())!;
  expect(linkBox.y).toBeGreaterThan(descriptionBox.y + descriptionBox.height);
  await vimeo.scrollIntoViewIfNeeded();
  await expect(vimeo).toBeInViewport({ ratio: 1 });
  await expect(player).toHaveJSProperty('controls', true);
  await expect(player).toHaveJSProperty('volume', 1);
  await expect.poll(() => player.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
});

test('META VERSE comes before the two-column IN VERSE preview', async ({ page }) => {
  await page.goto('./');
  const gallery = page.locator('.grid');
  const metaVerse = gallery.getByRole('link', { name: 'META VERSE', exact: true });
  const inVerse = gallery.getByRole('link', { name: 'IN VERSE', exact: true });

  for (const [width, columns] of [[1280, 3], [900, 2], [390, 1]]) {
    await page.setViewportSize({ width, height: 900 });
    const metaBox = (await metaVerse.boundingBox())!;
    const inBox = (await inVerse.boundingBox())!;
    if (columns === 3) {
      expect(inBox.y).toBeCloseTo(metaBox.y);
      expect(inBox.x).toBeCloseTo(metaBox.x + metaBox.width + 8);
    } else {
      expect(inBox.y).toBeGreaterThan(metaBox.y);
    }
    expect(inBox.width).toBeCloseTo(columns === 1 ? metaBox.width : 2 * metaBox.width + 8, 1);
  }
});

for (const [title, filename] of [
  ['FRESH BREEZER', 'fresh-breezer-preview'],
  ['iPhone Disintegration', 'iphone-dis-preview'],
  ['HANDS', 'hands-preview'],
  ['IN VERSE', 'in-verse-preview'],
  ['META VERSE', 'meta-verse-preview'],
]) {
  test(`${title} loads its preview on hover and restarts without pausing`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('./');
    const card = page.getByRole('link', { name: title });
    const video = card.locator('video');

    await expect(video).not.toHaveAttribute('src');
    await page.keyboard.press('Tab');
    await card.focus();
    await expect(video).not.toHaveAttribute('src');

    await card.hover();
    await expect(video).toHaveAttribute('src', new RegExp(`/${filename}\\.[^/]+\\.mp4$`));
    await expect(video).toHaveJSProperty('muted', true);
    await expect(video).toHaveJSProperty('loop', true);
    await expect(video).toHaveJSProperty('playsInline', true);
    await expect.poll(() => video.evaluate((element) => element.currentTime)).toBeGreaterThan(0);
    await expect(video).toHaveAttribute('data-playing', '');

    await video.evaluate((element) => { element.currentTime = 1.5; });
    await page.mouse.move(0, 0);
    await expect(video).toHaveJSProperty('paused', false);
    expect(await video.evaluate((element) => element.currentTime)).toBeLessThan(1);
    await expect(video).toHaveCSS('opacity', '0');

    await video.evaluate((element) => { element.currentTime = 1.5; });
    await card.hover();
    expect(await video.evaluate((element) => element.currentTime)).toBeLessThan(1);
    await expect(video).toHaveCSS('opacity', '1');
  });
}

test('Fresh Breezer shows its cover with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const card = page.getByRole('link', { name: 'FRESH BREEZER' });
  await card.hover();
  await expect(card.locator('img')).toBeVisible();
  await expect(card.locator('video')).not.toHaveAttribute('src');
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
  await expect(titleText).toHaveCSS('font-weight', '350');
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
  await expect(page.locator('[data-work] .title').first()).toHaveCSS('position', 'static');
  await ctx.close();
});

test('clicking a cover navigates to the work detail URL', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'CLOTHS' }).click();
  await expect(page).toHaveURL(/\/work\/cloths\/?$/);
});
