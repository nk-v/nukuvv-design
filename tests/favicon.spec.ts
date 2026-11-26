import { test, expect } from '@playwright/test';

test('favicon link is on every page and resolves', async ({ page, request }) => {
  await page.goto('./');
  const hrefs = await page.locator('main a[href*="work/"]').evaluateAll((as) =>
    [...new Set(as.map((a) => (a as HTMLAnchorElement).href))],
  );
  expect(hrefs.length).toBeGreaterThan(0);
  const urls = [page.url(), new URL('cv', page.url()).href, ...hrefs];
  for (const url of urls) {
    await page.goto(url);
    const icon = page.locator('head link[rel~="icon"]');
    await expect(icon).toHaveCount(1);
    const href = await icon.evaluate((l) => (l as HTMLLinkElement).href);
    expect((await request.get(href)).status(), url).toBe(200);
  }
});
