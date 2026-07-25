import { test, expect } from '@playwright/test';

test('verify live customizer terrain feature has been completely removed', async ({ page }) => {
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:5173';
  const targetUrl = `${baseUrl}/order`;
  console.log('Navigating to live branch deployment:', targetUrl);
  
  await page.setViewportSize({ width: 412, height: 915 }); // Galaxy S25 size or custom viewport
  await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 });

  // Wait for the customizer tabs
  const personalizeNavBtn = page.locator('button:has-text("Personalize")');
  await expect(personalizeNavBtn).toBeVisible();

  // Click on Personalize tab if it's not active (it should be active by default or clickable)
  await personalizeNavBtn.click();
  await page.waitForTimeout(500);

  // Verify that the "Upload" and "Text" sub-tabs are visible
  const uploadSubTab = page.locator('button:has-text("Upload")');
  const textSubTab = page.locator('button:has-text("Text")');
  await expect(uploadSubTab).toBeVisible();
  await expect(textSubTab).toBeVisible();

  // Verify that "Terrain" is NOT visible as a sub-tab button
  const terrainSubTab = page.locator('button:has-text("Terrain")');
  await expect(terrainSubTab).not.toBeVisible();

  console.log('SUCCESS: Terrain sub-tab option is completely absent!');

  // Take screenshot of live personalization panel
  const screenshotPath = 'test-results';
  await page.screenshot({ path: screenshotPath });
  console.log('Live verification screenshot saved to:', screenshotPath);
});
