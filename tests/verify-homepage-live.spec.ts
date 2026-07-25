import { test, expect } from '@playwright/test';

test('verify live homepage loads, slides carousel, and opens modal successfully', async ({ page }) => {
  const url = '/?test=true';
  console.log(`Navigating to live homepage: ${url}`);
  
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });

  // Wait for the main heading
  const heading = page.locator('h1:has-text("Premium Custom Apparel")');
  await expect(heading).toBeVisible();
  console.log('Heading "Premium Custom Apparel" is visible.');

  // Next chevron selector
  const nextBtn = page.locator('button[aria-label="Next slide"]').first();

  // Verify Slide 1: Design Custom Shirt
  const card1 = page.locator('h2:has-text("Design Custom Shirt")');
  await expect(card1).toBeVisible();
  console.log('Slide 1: "Design Custom Shirt" is visible.');

  // Click Next to slide to Slide 2
  await nextBtn.click();
  await page.waitForTimeout(800); // wait for transition animation

  // Verify Slide 2: Gift Someone Special
  const card2 = page.locator('h2:has-text("Gift Someone Special")');
  await expect(card2).toBeVisible();
  console.log('Slide 2: "Gift Someone Special" is visible.');

  // Click Next to wrap around to Slide 1
  await nextBtn.click();
  await page.waitForTimeout(800);
  await expect(card1).toBeVisible();
  console.log('Slide wraps back to Slide 1 correctly.');

  // Verify modal is not visible initially
  const modalHeading = page.locator('h3:has-text("Claim Free Custom T-Shirt")');
  await expect(modalHeading).not.toBeVisible();

  // Click "Free Shirt 🎁" button in Header to trigger the modal pop-up (Desktop)
  const freeShirtHeaderBtn = page.locator('nav[aria-label="Main navigation"] button:has-text("Free Shirt")');
  await freeShirtHeaderBtn.click();
  await page.waitForTimeout(400); // wait for transition

  // Verify modal opens successfully
  await expect(modalHeading).toBeVisible();
  console.log('Success: Modal pop-up opens on desktop with "Claim Free Custom T-Shirt" heading.');

  // Verify email input inside modal is visible
  const emailInput = page.locator('input[placeholder="Enter your email"]');
  await expect(emailInput).toBeVisible();

  // Take screenshot of desktop view with modal overlay
  const desktopScreenshotPath = 'test-results';
  await page.screenshot({ path: desktopScreenshotPath });
  console.log('Desktop screenshot saved to:', desktopScreenshotPath);

  // Click Close (X) button to verify modal closing
  const closeBtn = page.locator('button[aria-label="Close modal"]');
  await closeBtn.click();
  await page.waitForTimeout(400);

  // Verify modal is closed
  await expect(modalHeading).not.toBeVisible();
  console.log('Success: Modal closes correctly.');

  // Set viewport to mobile size
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(1000);

  // Open mobile menu
  const menuToggle = page.locator('button[aria-label="Open menu"]');
  await menuToggle.click();
  await page.waitForTimeout(400);
  
  // Click "Free Shirt 🎁" button in mobile menu
  const freeShirtMobileBtn = page.locator('nav[aria-label="Mobile navigation"] button:has-text("Free Shirt")');
  await freeShirtMobileBtn.click();
  await page.waitForTimeout(400);
  
  // Verify modal opens successfully on mobile
  await expect(modalHeading).toBeVisible();
  console.log('Success: Modal pop-up opens on mobile.');

  const mobileScreenshotPath = 'test-results';
  await page.screenshot({ path: mobileScreenshotPath });
  console.log('Mobile screenshot saved to:', mobileScreenshotPath);
});
