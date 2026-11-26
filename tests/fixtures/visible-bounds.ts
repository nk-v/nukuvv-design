import type { Locator } from '@playwright/test';

export async function visibleBounds(locator: Locator) {
  const bounds = await locator.boundingBox();
  if (!bounds) throw new Error(`Expected a visible bounding box for ${locator}.`);
  return bounds;
}
