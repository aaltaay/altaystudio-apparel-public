import { test, expect } from '@playwright/test';

test('verify height of personalize sub-tabs matches exactly', async ({ page }) => {
  await page.goto('http://localhost:5175/gift', { waitUntil: 'load' });
  await page.waitForSelector('#gift-studio-tabs button:has-text("Design")');

  // Select a template to navigate to "Personalize" tab
  // If the drawer is not open, click the button to open it
  const templateButton = page.locator('button:has-text("Golden Laurel Crest")').last();
  if (!await templateButton.isVisible()) {
    await page.locator('button:has-text("Change Design Style"), button:has(img).w-full').first().click();
    await page.waitForTimeout(500);
  }
  await templateButton.click();
  await page.waitForTimeout(500);

  // Locate the content wrapper with class h-[125px]
  const contentWrapper = page.locator('.h-\\[125px\\]');
  await expect(contentWrapper).toBeVisible();

  // Make sure we are on "Photo" subtab first
  const photoSubtabBtn = page.locator('button:has-text("Photo")');
  await photoSubtabBtn.click();
  await page.waitForTimeout(300);

  const photoLabel = page.locator('label:has-text("Select Image File")');
  await expect(photoLabel).toBeVisible();
  
  const photoBox = await contentWrapper.boundingBox();
  expect(photoBox).not.toBeNull();
  const photoHeight = photoBox!.height;
  console.log(`Photo subtab height: ${photoHeight}px`);

  // Switch to Details subtab
  const detailsSubtabBtn = page.locator('button:has-text("Details")');
  await detailsSubtabBtn.click();
  await page.waitForTimeout(300);

  const detailsTrigger = page.locator('button:has-text("Customize Card Details")');
  await expect(detailsTrigger).toBeVisible();

  const detailsBox = await contentWrapper.boundingBox();
  expect(detailsBox).not.toBeNull();
  const detailsHeight = detailsBox!.height;
  console.log(`Details subtab height: ${detailsHeight}px`);

  // Assert they are exactly equal!
  expect(photoHeight).toBeCloseTo(detailsHeight, 0.1);
  console.log('Verification successful: heights match perfectly!');
});
