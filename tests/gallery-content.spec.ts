import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { withGalleryWork } from './fixtures/gallery-content';

test('a newly authored work joins the gallery with its chosen size and crop', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1280, height: 900 });
  await withGalleryWork(page, 'added-work', `---
title: Added work
order: 8
size: large
aspectRatio: "3:4"
cover: ../../assets/works/work-01/01.jpg
media:
  - type: image
    src: ../../assets/works/work-01/01.jpg
---
`, async () => {
    const previous = page.getByRole('link', { name: 'Work 07' });
    const added = page.getByRole('link', { name: 'Added work' });
    await expect(page.getByRole('list').getByRole('link').last()).toHaveAccessibleName('Added work');
    const previousCover = (await previous.locator('img').boundingBox())!;
    const addedCover = (await added.locator('img').boundingBox())!;
    expect(Math.abs(addedCover.y - previousCover.y)).toBeLessThan(1);
    expect(addedCover.x).toBeGreaterThan(previousCover.x + previousCover.width);
    expect(addedCover.width).toBeGreaterThan(previousCover.width * 1.2);
    expect(addedCover.width / addedCover.height).toBeCloseTo(0.75, 2);

    await added.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Added work');
  });
});

test('an authored anchor starts a row and following covers still flow in order', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1280, height: 900 });
  const previous = page.getByRole('link', { name: 'Work 05' });
  const anchored = page.getByRole('link', { name: 'Work 06' });
  const following = page.getByRole('link', { name: 'Work 07' });

  await page.goto('./');
  const previousUnanchored = (await previous.locator('img').boundingBox())!;
  const withoutAnchor = (await anchored.locator('img').boundingBox())!;
  expect(Math.abs(withoutAnchor.y - previousUnanchored.y)).toBeLessThan(1);

  const work = await readFile('src/content/works/work-06.md', 'utf8');
  const anchoredWork = work.replace(/^---\r?\n/, '---\nanchor: row-start\n');
  await withGalleryWork(page, 'work-06', anchoredWork, async () => {
    const previousCover = (await previous.locator('img').boundingBox())!;
    const anchoredCover = (await anchored.locator('img').boundingBox())!;
    const followingCover = (await following.locator('img').boundingBox())!;
    const gallery = (await page.getByRole('list').boundingBox())!;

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
