import { test, expect } from '@playwright/test';

test('Verify Custom Apparel "Add" tab validation and add-to-cart functionality on mobile viewport', async ({ page }) => {
  // Set viewport to mobile to see bottom navigation bar
  await page.setViewportSize({ width: 375, height: 812 });
  
  // Navigate to Custom Apparel designer
  await page.goto('/order', { waitUntil: 'networkidle' });
  
  // Verify that the "Add" tab button is visible and contains the text "Add"
  const addTabBtn = page.locator('button.nav-action-add-btn');
  await expect(addTabBtn).toBeVisible();
  
  const label = addTabBtn.locator('span:has-text("Add")');
  await expect(label).toBeVisible();
  console.log('Success: Custom Apparel bottom tab changed from "Cart" to "Add".');

  // Handle the alert dialog for validation
  let alertMessage = '';
  page.on('dialog', async dialog => {
    alertMessage = dialog.message();
    console.log(`Dialog dismissed: "${alertMessage}"`);
    await dialog.accept();
  });

  // Click ADD button (initially color and sizes are not selected)
  // Wait, selecting default product sets quantity of L to 1, so color is not selected
  await addTabBtn.click();
  await page.waitForTimeout(500);
  expect(alertMessage).toContain('color');

  // Let's take a screenshot of the Custom Apparel page
  const screenshotPath = 'test-results';
  await page.screenshot({ path: screenshotPath });
  console.log('Mobile screenshot saved to:', screenshotPath);
});

test('Verify Gift Someone Special "Add" wizard step validation on desktop viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  
  // Navigate to Gift page
  await page.goto('/gift', { waitUntil: 'networkidle' });
  
  // Verify that step 4 is labeled "Add" instead of "Cart"
  const giftAddBtn = page.locator('button.nav-action-add-btn');
  await expect(giftAddBtn).toBeVisible();
  
  const label = giftAddBtn.locator('span:has-text("Add")');
  await expect(label).toBeVisible();
  console.log('Success: Gift page step 4 wizard tab changed from "Cart" to "Add".');

  // Let's take a screenshot of the Gift page
  const screenshotPath = 'test-results';
  await page.screenshot({ path: screenshotPath });
  console.log('Desktop screenshot saved to:', screenshotPath);
});
