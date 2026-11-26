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
