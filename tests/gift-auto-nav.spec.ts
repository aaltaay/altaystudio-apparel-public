import { test, expect } from '@playwright/test';

test('verify gift studio auto-navigation and completed tab green highlights', async ({ page }) => {
  console.log('Navigating to live gift page...');
  await page.goto('/gift', { waitUntil: 'load' });
  await page.waitForSelector('#gift-studio-tabs button:has-text("Design")');

  // Verify tab 1 (Design) is currently active (should have amber bg class)
  const designBtn = page.locator('#gift-studio-tabs button:has-text("Design")');
  await expect(designBtn).toBeVisible();
  await expect(designBtn).toHaveClass(/bg-amber/);

  // 1. Open the template selection drawer manually
  console.log('Opening template drawer manually...');
  await page.locator('button:has(img).w-full').first().click();
  await page.waitForSelector('text=Choose a Design Template');
  await page.waitForTimeout(500);

  // 2. Select Golden Laurel Crest template in the drawer
  console.log('Selecting Laurel Crest template...');
  await page.locator('button:has-text("Golden Laurel Crest")').last().click();
  await page.waitForTimeout(500);

  // 3. Verify auto-navigation moved the active tab to "Personalize"
  const personalizeBtn = page.locator('#gift-studio-tabs button:has-text("Personalize")');
  await expect(personalizeBtn).toHaveClass(/bg-amber/);

  // 4. Verify that "Design" tab now has the checkmark and green color classes because it is completed
  await expect(designBtn).toHaveClass(/text-emerald/);
  const designCheck = designBtn.locator('svg.lucide-check');
  await expect(designCheck).toBeVisible();

  // Save screenshot of the state
  const ssPath1 = 'test-results';
  await page.screenshot({ path: ssPath1, fullPage: true });
  console.log('Design completed screenshot saved to:', ssPath1);

  // 5. Enter personalization details to complete step 2
  console.log('Entering personalization details...');
  await page.locator('button:has-text("💌 Details")').click();
  await page.waitForTimeout(200);

  // Open the details modal
  await page.locator('button:has-text("Customize Card Details")').click();
  await page.waitForTimeout(200);

  await page.fill('input[placeholder*="Someone"]', 'Ahmi');
  await page.fill('textarea', 'Hope you like this Classic Laurel design!');
  await page.locator('button:has-text("Save Details")').click();
  await page.waitForTimeout(200);

  // Navigate to step 3 (Garment)
  console.log('Navigating to Garment tab...');
  const garmentBtn = page.locator('#gift-studio-tabs button:has-text("Garment")');
  await garmentBtn.click();
  await page.waitForTimeout(500);

  // Verify Personalize tab is now green (completed) and shows the checkmark since we navigated away from it
  await expect(personalizeBtn).toHaveClass(/text-emerald/);
  const personalizeCheck = personalizeBtn.locator('svg.lucide-check');
  await expect(personalizeCheck).toBeVisible();

  // Save screenshot of Personalize completed state
  const ssPath2 = 'test-results';
  await page.screenshot({ path: ssPath2, fullPage: true });
  console.log('Personalize completed screenshot saved to:', ssPath2);

  // 6. Select a garment to complete step 3
  console.log('Selecting garment quantity...');
  await page.locator('button:has-text("Short Sleeve")').first().click();
  await page.waitForTimeout(500);

  // Click "+" on M size inside the drawer
  await page.locator('div.flex.items-center.justify-between.py-3').filter({ has: page.locator('span', { hasText: /^M$/ }) }).locator('button').last().click();
  await page.waitForTimeout(200);

  // Close the sizes drawer
  await page.locator('button:has-text("Done")').click();
  await page.waitForTimeout(500);

  // Navigate back to Design template to verify that the Garment step turns green as well
  await designBtn.click();
  await page.waitForTimeout(500);

  await expect(garmentBtn).toHaveClass(/text-emerald/);
  const garmentCheck = garmentBtn.locator('svg.lucide-check');
  await expect(garmentCheck).toBeVisible();

  // Save final screenshot showing all steps completed (with green/checkmark state)
  const ssPath3 = 'test-results';
  await page.screenshot({ path: ssPath3, fullPage: true });
  console.log('Garment completed screenshot saved to:', ssPath3);
});
