import { test, expect } from '@playwright/test';

test('verify gift templates page loads and allows selecting designs', async ({ page }) => {
  const port = process.env.TEST_PORT || '5174';
  await page.goto(`http://localhost:${port}/gift`, { waitUntil: 'load' });
  await page.waitForSelector('#gift-studio-tabs button:has-text("Design")');

  // 1. Verify tab 1 header is active
  expect(page.locator('#gift-studio-tabs button:has-text("Design")')).toBeVisible();
  expect(page.locator('text=Current Design Template')).toBeVisible();

  // 2. Click each template card in the selection drawer to verify state updates without error
  const cards = [
    { id: 'polaroid', name: 'Classic Polaroid' },
    { id: 'crest', name: 'Golden Laurel Crest' },
    { id: 'stamp', name: 'Retro Postage Stamp' },
    { id: 'heart', name: 'Sweet Heart Wreath' }
  ];

  for (const card of cards) {
    console.log(`Selecting template: ${card.name}`);
    // Ensure we are on the Design tab and the drawer is open.
    // If the drawer is not visible, click the Design tab to switch and open it.
    const drawerTitle = page.locator('text=Choose a Design Template');
    if (!await drawerTitle.isVisible()) {
      await page.locator('#gift-studio-tabs button:has-text("Design")').click();
      await page.locator('button:has(img).w-full').first().click();
      await page.waitForSelector('text=Choose a Design Template');
      await page.waitForTimeout(200);
    }
    // Click the card option inside the drawer overlay
    await page.locator(`button:has-text("${card.name}")`).last().click();
    await page.waitForTimeout(200);
  }

  // 3. Move to Personalize tab
  console.log('Navigating to Personalize tab...');
  await page.locator('#gift-studio-tabs button:has-text("Personal")').click();
  await page.waitForTimeout(200);

  // Click the Details sub-tab
  await page.locator('button:has-text("💌 Details")').click();
  await page.waitForTimeout(200);

  // Open the details modal
  await page.locator('button:has-text("Customize Card Details")').click();
  await page.waitForTimeout(200);

  await expect(page.locator('text=Recipient Name')).toBeVisible();

  // Enter some sample details
  await page.fill('input[placeholder*="Someone"]', 'Alice');
  await page.fill('textarea', 'Happy Birthday!');
  await page.locator('button:has-text("Save Details")').click();
  await page.waitForTimeout(200);
  
  // Take screenshot of personalization tab
  const screenshotPathCustomize = 'test-results';
  await page.screenshot({ path: screenshotPathCustomize, fullPage: true });

  // 4. Move to Garment & Size tab
  console.log('Navigating to Garment & Size tab...');
  await page.locator('#gift-studio-tabs button:has-text("Garment")').click();
  await page.waitForTimeout(200);
  expect(page.locator('text=Short Sleeve').first()).toBeVisible();

  // Open the sizes drawer by clicking the Short Sleeve option
  console.log('Opening sizes drawer...');
  await page.locator('button:has-text("Short Sleeve")').first().click();
  await page.waitForTimeout(400);

  // Increment some sizes to test multi-select size grid
  console.log('Incrementing sizes in multi-select grid...');
  await page.locator('div.flex.items-center.justify-between.py-3').filter({ has: page.locator('span', { hasText: /^M$/ }) }).locator('button').last().click();
  await page.waitForTimeout(100);
  await page.locator('div.flex.items-center.justify-between.py-3').filter({ has: page.locator('span', { hasText: /^L$/ }) }).locator('button').last().click();
  // Close the sizes drawer
  console.log('Closing sizes drawer...');
  await page.locator('button:has-text("Done")').click();
  await page.waitForTimeout(400);

  // 5. Move to Checkout tab
  console.log('Navigating to Checkout tab...');
  await page.locator('#gift-studio-tabs button:has-text("Add")').click();
  await page.waitForTimeout(1000);
  await expect(page.locator('text=Your Cart').first()).toBeVisible();

  // Take final screenshot of checkout tab
  const screenshotPathFinal = 'test-results';
  await page.screenshot({ path: screenshotPathFinal, fullPage: true });
  console.log('E2E validation screenshots saved.');
});
