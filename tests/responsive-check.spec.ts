import { test, expect } from '@playwright/test';

const SCREENSHOT_DIR = 'test-results';

/**
 * Responsive check: verify that /order and /gift pages fit within the viewport
 * on all configured devices (no scroll overflow).
 */

test('gift page fits within viewport (no scroll)', async ({ page }, testInfo) => {
  await page.goto('/gift', { waitUntil: 'networkidle', timeout: 30000 });

  // Disable animations for consistent screenshots
  await page.addStyleTag({
    content: `*, *::before, *::after {
      animation-duration: 0s !important;
      animation-delay: 0s !important;
      transition-duration: 0s !important;
      transition-delay: 0s !important;
    }`,
  });

  await page.waitForTimeout(500);

  const metrics = await page.evaluate(() => {
    const html = document.documentElement;
    const body = document.body;
    return {
      htmlScrollHeight: html.scrollHeight,
      htmlClientHeight: html.clientHeight,
      bodyScrollHeight: body.scrollHeight,
      bodyClientHeight: body.clientHeight,
      windowInnerHeight: window.innerHeight,
    };
  });

  console.log(`[${testInfo.project.name}] Gift page metrics:`, JSON.stringify(metrics));

  // Save screenshot for visual inspection
  const deviceName = testInfo.project.name.replace(/\s+/g, '-').toLowerCase();
  await page.screenshot({ path: `${SCREENSHOT_DIR}/gift-${deviceName}.png` });

  // Assert no scroll overflow (allow 5px tolerance for sub-pixel rounding)
  expect(metrics.htmlScrollHeight, `Gift page overflows on ${testInfo.project.name}`).toBeLessThanOrEqual(metrics.htmlClientHeight + 5);
});

test('order page fits within viewport (no scroll)', async ({ page }, testInfo) => {
  await page.goto('/order', { waitUntil: 'networkidle', timeout: 30000 });

  await page.addStyleTag({
    content: `*, *::before, *::after {
      animation-duration: 0s !important;
      animation-delay: 0s !important;
      transition-duration: 0s !important;
      transition-delay: 0s !important;
    }`,
  });

  await page.waitForTimeout(500);

  const metrics = await page.evaluate(() => {
    const html = document.documentElement;
    const body = document.body;
    return {
      htmlScrollHeight: html.scrollHeight,
      htmlClientHeight: html.clientHeight,
      bodyScrollHeight: body.scrollHeight,
      bodyClientHeight: body.clientHeight,
      windowInnerHeight: window.innerHeight,
    };
  });

  console.log(`[${testInfo.project.name}] Order page metrics:`, JSON.stringify(metrics));

  const deviceName = testInfo.project.name.replace(/\s+/g, '-').toLowerCase();
  await page.screenshot({ path: `${SCREENSHOT_DIR}/order-${deviceName}.png` });

  // Assert no scroll overflow (allow 5px tolerance)
  expect(metrics.htmlScrollHeight, `Order page overflows on ${testInfo.project.name}`).toBeLessThanOrEqual(metrics.htmlClientHeight + 5);
});

test('homepage footer is hidden on mobile', async ({ page }, testInfo) => {
  // Only test on mobile devices
  if (!testInfo.project.use?.isMobile) {
    test.skip();
    return;
  }

  await page.goto('/', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(500);

  // Close any promo modal that may have appeared
  const closeButton = page.locator('[aria-label="Close"]').first();
  if (await closeButton.isVisible({ timeout: 2000 }).catch(() => false)) {
    await closeButton.click();
    await page.waitForTimeout(300);
  }

  const footerVisible = await page.locator('footer[role="contentinfo"]').isVisible();
  expect(footerVisible, `Footer should be hidden on mobile (${testInfo.project.name})`).toBe(false);

  const deviceName = testInfo.project.name.replace(/\s+/g, '-').toLowerCase();
  await page.screenshot({ path: `${SCREENSHOT_DIR}/homepage-${deviceName}.png`, fullPage: true });
});
