import { test, expect } from '@playwright/test';

test('verify tilt slider visibility in text tab without scrolling', async ({ page }) => {
  // Set viewport to mobile to see bottom navigation bar
  await page.setViewportSize({ width: 375, height: 812 });

  console.log('Navigating to customizer order page...');
  await page.goto('/order', { waitUntil: 'networkidle' });

  // Click on the bottom Personalize navigation tab
  console.log('Clicking on bottom Personalize navigation tab...');
  // Find the button in the bottom navigation bar that says "Personalize"
  const bottomTextTab = page.locator('button:has-text("Personalize")').last();
  await bottomTextTab.click();

  // Wait for tab animation to settle
  await page.waitForTimeout(500);

  // Click on the sub-tab "✏️ Text" to open the text overlay designer
  console.log('Clicking on sub-tab ✏️ Text...');
  const subTextTab = page.locator('button:has-text("Text")').first();
  await subTextTab.click();

  // Wait for sub-tab transition
  await page.waitForTimeout(500);

  // Check if the tilt range slider is visible
  const tiltSlider = page.locator('input[type="range"]');
  await expect(tiltSlider).toBeVisible();

  // Evaluate if the slider's bounding rect is fully within the viewport
  const isSliderVisibleInViewport = await tiltSlider.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
  });

  console.log('Is Tilt Slider visible in viewport without scrolling?', isSliderVisibleInViewport);
  expect(isSliderVisibleInViewport).toBe(true);

  // Take a screenshot to visually confirm
  const screenshotPath = 'test-results';
  await page.screenshot({ path: screenshotPath });
  console.log('Screenshot saved to:', screenshotPath);
});
