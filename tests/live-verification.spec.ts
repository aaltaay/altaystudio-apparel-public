import { test, expect } from '@playwright/test';

test('verify live gift page loads successfully and drawer is open', async ({ page }) => {
  const targetUrl = (process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:5173') + '/gift';
  console.log('Navigating to live branch deployment:', targetUrl);
  await page.goto(targetUrl, { waitUntil: 'load' });
  await page.waitForSelector('#gift-studio-tabs button:has-text("Design")');

  // Verify tab 1 header is active
  await expect(page.locator('#gift-studio-tabs button:has-text("Design")')).toBeVisible();
  
  // Verify template selection drawer is NOT open immediately on load
  const drawerHeader = page.locator('text=Choose a Design Template');
  await expect(drawerHeader).not.toBeVisible();
  console.log('SUCCESS: Template selection drawer is closed immediately on load!');

  // Click the current design card to open the drawer
  await page.locator('button:has(img).w-full').first().click();
  await expect(drawerHeader).toBeVisible();
  console.log('SUCCESS: Template selection drawer opens successfully on click!');

  // Take screenshot of live deployment
  const screenshotPath = 'test-results';
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log('Live verification screenshot saved to:', screenshotPath);
});
