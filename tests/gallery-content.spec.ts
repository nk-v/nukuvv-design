import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { visibleBounds } from './fixtures/visible-bounds';
import { withGalleryWorks } from './fixtures/gallery-content';

test('a newly authored work joins the gallery with its chosen size and crop', async ({ page, baseURL }) => {
  test.slow();
  await page.setViewportSize({ width: 1280, height: 900 });
  await withGalleryWorks(page, baseURL, { 'added-work': `---
title: Added work
order: 8
size: large
aspectRatio: "3:4"
cover: ../../assets/works/work-01/01.jpg
media:
  - type: image
    src: ../../assets/works/work-01/01.jpg
---
` }, async () => {
    const previous = page.getByRole('link', { name: 'Work 07' });
    const added = page.getByRole('link', { name: 'Added work' });
    await expect(page.getByRole('list').getByRole('link').last()).toHaveAccessibleName('Added work');
    const previousCover = await visibleBounds(previous.locator('img'));
    const addedCover = await visibleBounds(added.locator('img'));
    expect(Math.abs(addedCover.y - previousCover.y)).toBeLessThan(1);
    expect(addedCover.x).toBeGreaterThan(previousCover.x + previousCover.width);
    expect(addedCover.width).toBeGreaterThan(previousCover.width * 1.2);
    expect(addedCover.width / addedCover.height).toBeCloseTo(0.75, 2);

    await added.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Added work');
  });
});

test('an authored anchor starts a row and following covers still flow in order', async ({ page, baseURL }) => {
  test.slow();
  await page.setViewportSize({ width: 1280, height: 900 });
  const previous = page.getByRole('link', { name: 'Work 05' });
  const anchored = page.getByRole('link', { name: 'Work 06' });
  const following = page.getByRole('link', { name: 'Work 07' });

  await page.goto('./');
  const previousUnanchored = await visibleBounds(previous.locator('img'));
  const withoutAnchor = await visibleBounds(anchored.locator('img'));
  expect(Math.abs(withoutAnchor.y - previousUnanchored.y)).toBeLessThan(1);

  const work = await readFile('src/content/works/work-06.md', 'utf8');
  const anchoredWork = work.replace(/^---\r?\n/, '---\nanchor: row-start\n');
  await withGalleryWorks(page, baseURL, { 'work-06': anchoredWork }, async () => {
    const previousCover = await visibleBounds(previous.locator('img'));
    const anchoredCover = await visibleBounds(anchored.locator('img'));
    const followingCover = await visibleBounds(following.locator('img'));
    const gallery = await visibleBounds(page.getByRole('list'));

    expect(anchoredCover.y).toBeGreaterThan(previousCover.y + previousCover.height);
    expect(Math.abs(anchoredCover.x - gallery.x)).toBeLessThan(1);
    expect(Math.abs(followingCover.y - anchoredCover.y)).toBeLessThan(1);
    expect(followingCover.x).toBeGreaterThan(anchoredCover.x + anchoredCover.width);
    expect(anchoredCover.width).toBeGreaterThan(followingCover.width);
    expect(anchoredCover.width / anchoredCover.height).toBeCloseTo(1, 2);
    expect(followingCover.width / followingCover.height).toBeCloseTo(0.8, 2);

    await previous.focus();
    await page.keyboard.press('Tab');
    await expect(anchored).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(following).toBeFocused();
  });
});

test('sparse anchor and final rows leave unusual cover crops large enough to view', async ({ page, baseURL }) => {
  test.slow();
  await page.setViewportSize({ width: 1280, height: 900 });

  const cropWork = async (slug: string, ratio: string) => {
    const work = await readFile(`src/content/works/${slug}.md`, 'utf8');
    return work.replace(/^size: .+$/m, 'size: small')
      .replace(/^aspectRatio: .+$/m, `aspectRatio: "${ratio}"\nanchor: row-start`);
  };

  await withGalleryWorks(page, baseURL, {
    'work-06': await cropWork('work-06', '1:9'),
    'work-07': await cropWork('work-07', '10:1'),
  }, async () => {
    const portrait = page.getByRole('link', { name: 'Work 06' }).locator('img');
    const landscape = page.getByRole('link', { name: 'Work 07' }).locator('img');
    await expect.poll(async () => (await visibleBounds(portrait)).width).toBeGreaterThanOrEqual(92);
    await expect.poll(async () => (await visibleBounds(landscape)).height).toBeGreaterThanOrEqual(80);
  });
});

test('an unbroken title wraps without causing horizontal scrolling on a narrow pointer layout', async ({ page, baseURL }) => {
  test.slow();
  await page.setViewportSize({ width: 360, height: 900 });

  const work = await readFile('src/content/works/work-01.md', 'utf8');
  const title = `Unbroken${'Title'.repeat(20)}`;
  const retitledWork = work.replace(/^title: .+$/m, `title: ${title}`);
  await withGalleryWorks(page, baseURL, { 'work-01': retitledWork }, async () => {
    const link = page.getByRole('link', { name: title });
    const caption = link.getByText(title);
    const fitsViewport = () => page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return scrollWidth <= clientWidth;
    });
    await expect(caption).toHaveCSS('opacity', '0');
    await expect.poll(fitsViewport).toBe(true);
    await link.hover();
    await expect(caption).toHaveCSS('opacity', '1');
    await expect.poll(fitsViewport).toBe(true);
  });
});
