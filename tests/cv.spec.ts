import { test, expect } from '@playwright/test';

test('CV page renders MDX sections and a PDF link', async ({ page }) => {
  await page.goto('./cv');
  const cv = page.locator('.cv');
  await expect(cv).toHaveCSS('font-family', /^"?Helvetica Neue"?, Helvetica, Arial, sans-serif$/);
  const title = cv.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('Nikita Vidmanov');
  await expect(title).toHaveCSS('text-transform', 'none');
  const role = cv.getByRole('heading', { level: 2, name: 'CG Generalist' });
  await expect(role).toHaveCSS('text-transform', 'uppercase');
  await expect(role).toHaveCSS('font-size', '22px');

  for (const name of ['Experience', 'Awards & Screenings', 'Education', 'Skills', 'Contact']) {
    const heading = page.getByRole('heading', { level: 2, name });
    await expect(heading).toBeVisible();
    await expect(heading).toHaveCSS('font-family', /^"?Helvetica Neue"?, Helvetica, Arial, sans-serif$/);
    await expect(heading).toHaveCSS('font-weight', '500');
    await expect(heading).toHaveCSS('text-transform', 'uppercase');
    await expect(heading).toHaveCSS('font-size', '22px');
  }
  const entryLabels = cv.locator('li > strong');
  await expect(entryLabels).toHaveCount(6);
  for (const label of await entryLabels.all()) {
    await expect(label).toHaveCSS('font-family', /^"?Helvetica Neue"?,/);
    await expect(label).toHaveCSS('font-weight', '400');
    await expect(label).toHaveCSS('text-transform', 'uppercase');
  }
  for (const name of ['Disciplines', 'Software', 'Renderers']) {
    const label = cv.locator('.skills dt').filter({ hasText: name });
    await expect(label).toHaveCSS('font-family', /^"?Helvetica Neue"?,/);
    await expect(label).toHaveCSS('font-weight', '400');
    await expect(label).toHaveCSS('text-transform', 'uppercase');
  }
  const pdf = page.getByRole('link', { name: /download pdf/i });
  await expect(pdf).toBeVisible();
  await expect(pdf).toHaveAttribute('href', /\.pdf$/);

  const contactLinks = page.getByRole('heading', { name: 'Contact' }).locator('+ ul');
  const instagram = contactLinks.getByRole('link', { name: 'Instagram' });
  await expect(instagram).toHaveAttribute('href', 'https://www.instagram.com/nukuvv/');
  await expect(instagram.locator('p')).toHaveCount(0);
  await expect(instagram).toHaveCSS('background-size', '100% 1px');
  await expect(contactLinks.getByRole('link', { name: 'Telegram' }))
    .toHaveAttribute('href', 'https://t.me/nukuvv');
});

test('CV page is responsive without horizontal overflow', async ({ page }) => {
  for (const width of [320, 375, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./cv');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toHaveCSS('font-weight', '300');
    const bar = page.getByRole('banner');
    const brand = bar.getByRole('link', { name: 'NUKUVV', exact: true });
    const headerSize = await bar.evaluate((element) => getComputedStyle(element).fontSize);
    await expect(brand).toHaveCSS('font-size', `${parseFloat(headerSize) * 1.5}px`);
    await expect(brand).toHaveCSS('font-weight', '400');
    await expect(brand).toHaveCSS('font-family', /^"?Helvetica Neue"?,/);
    const brandLineCount = await brand.evaluate(async (element) => {
      const range = document.createRange();
      await document.fonts.ready;
      range.selectNodeContents(element);
      return range.getClientRects().length;
    });
    expect(brandLineCount).toBe(1);
    const navigation = bar.getByRole('navigation');
    if (width < 768) {
      await navigation.getByRole('button', { name: 'Menu' }).click();
    }
    const controls = navigation.getByRole('link');
    await expect(controls).toHaveCount(3);
    const navSize = await navigation.evaluate((element) => getComputedStyle(element).fontSize);
    for (const control of await controls.all()) {
      await expect(control).toHaveCSS('font-size', navSize);
      await expect(control).toHaveCSS('font-weight', '300');
    }
    await expect(page.getByRole('heading', { name: 'Contact' })).toBeVisible();
  }
});

test('CV link underline retracts right and redraws from the left on hover', async ({ page }) => {
  await page.goto('./cv');
  const link = page.getByRole('link', { name: 'Instagram', exact: true })
    .and(page.locator('a[href="https://www.instagram.com/fmtjetlag/"]'));
  await expect(link).toHaveCSS('background-size', '100% 1px');
  await link.hover();

  const frames = await link.evaluate((element) => {
    const animation = element.getAnimations()[0];
    animation.pause();
    return [120, 240, 360].map((time) => {
      animation.currentTime = time;
      const style = getComputedStyle(element);
      return [style.backgroundPositionX, parseFloat(style.backgroundSize)];
    });
  });
  const [[shrinkOrigin, shrinking], [, midpoint], [expandOrigin, expanding]] = frames;
  expect(shrinkOrigin).toBe('100%');
  expect(shrinking).toBeGreaterThan(0);
  expect(shrinking).toBeLessThan(100);
  expect(midpoint).toBe(0);
  expect(expandOrigin).toMatch(/^0(?:%|px)$/);
  expect(expanding).toBeGreaterThan(0);
  expect(expanding).toBeLessThan(100);

  await page.getByRole('heading', { name: 'Experience' }).hover();
  expect(await link.evaluate((element) => {
    const animation = element.getAnimations()[0];
    const progress = animation.effect?.getComputedTiming().progress;
    animation.play();
    return progress;
  })).toBeGreaterThan(0);
  await expect(link).toHaveCSS('animation-name', 'none');
  await expect(link).toHaveCSS('background-size', '100% 1px');
});

test('CV links remain underlined and navigate on touch', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, hasTouch: true, isMobile: true });
  try {
    await page.goto('./cv');
    const link = page.getByRole('link', { name: 'Dragon VFX', exact: true });
    await expect(link).toHaveCSS('background-size', '100% 1px');
    await link.tap();
    await expect(page).toHaveURL(/\/work\/dragon-vfx\/?$/);
  } finally {
    await page.close();
  }
});

test('CV Gmail address is a single animated mail link', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const navigation = page.getByRole('navigation');
  const menu = navigation.getByRole('button', { name: 'Menu' });
  await menu.click();
  await navigation.getByRole('link', { name: 'CV', exact: true }).click();
  await menu.click();
  await navigation.getByRole('link', { name: 'CONTACT', exact: true }).click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/\/cv\/?#contact$/);
  const link = page.locator('a[href="mailto:nukuvv.contact@gmail.com"]');
  await expect(link).toBeInViewport();
  await expect(link).toHaveCSS('text-transform', 'uppercase');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAccessibleName('nukuvv.contact@gmail.com');
  await expect(link).toHaveCSS('background-size', '100% 1px');
  await link.hover();
  await expect(link).toHaveCSS('animation-name', /redraw-underline/);
});
