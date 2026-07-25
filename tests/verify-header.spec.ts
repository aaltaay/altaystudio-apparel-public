import { test, expect } from '@playwright/test';

const SCREENSHOT_DIR = 'test-results';

test.describe('Verify Header Design on Live Subdomain', () => {
  const url = process.env.TEST_URL || 'http://localhost:5173/order';

  test('verify mobile header design', async ({ page }) => {
    // Set viewport to mobile size
    await page.setViewportSize({ width: 375, height: 812 }); // iPhone X
    
    console.log(`Navigating to mobile order page: ${url}`);
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    
    // Take mobile screenshot first for debugging
    const mobilePath = `${SCREENSHOT_DIR}\\mobile_header_verification.png`;
    await page.screenshot({ path: mobilePath });
    console.log(`Mobile screenshot saved to: ${mobilePath}`);
    
    // Verify ALTAY STUDIO branding is visible in header
    await expect(page.locator('header span:has-text("ALTAY")').first()).toBeVisible();
    await expect(page.locator('header span:has-text("STUDIO")').first()).toBeVisible();
    
    // Verify cart button is visible
    const cartBtn = page.locator('header button[aria-label^="Shopping cart"]');
    await expect(cartBtn).toBeVisible();
  });

  test('verify desktop header design', async ({ page }) => {
    // Set viewport to desktop size
    await page.setViewportSize({ width: 1440, height: 900 });
    
    console.log(`Navigating to desktop order page: ${url}`);
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    
    // Take desktop screenshot first for debugging
    const desktopPath = `${SCREENSHOT_DIR}\\desktop_header_verification.png`;
    await page.screenshot({ path: desktopPath });
    console.log(`Desktop screenshot saved to: ${desktopPath}`);
    
    // Verify ALTAY STUDIO branding is visible
    await expect(page.locator('span:has-text("ALTAY")').first()).toBeVisible();
    await expect(page.locator('span:has-text("STUDIO")').first()).toBeVisible();
    
    // Verify navigation links are present in desktop header
    await expect(page.locator('header nav a:has-text("Custom Order")')).toBeVisible();
    await expect(page.locator('header nav a:has-text("Send a Gift")')).toBeVisible();

    // Verify toggles inside InteractiveDesigner toolbar
    const wireframeBtn = page.locator('button:has-text("wireframe")');
    await expect(wireframeBtn).toBeVisible();
  });
});
