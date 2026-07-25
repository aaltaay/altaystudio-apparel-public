import { test, expect } from '@playwright/test';
import * as path from 'path';

test.describe('Altay Studio Categories and Order Tracking Verification', () => {
  
  test('Shop Page category filtering and product grid', async ({ page }) => {
    // 1. Navigate to the shop page on the live subdomain
    console.log('Navigating to shop page...');
    const response = await page.goto('/store', { waitUntil: 'networkidle', timeout: 30000 });
    expect(response?.status()).toBe(200);

    // Give the page a moment to stabilize
    await page.waitForTimeout(2000);

    // 2. Verify the product grid exists
    const grid = page.locator('main section').last();
    await expect(grid).toBeVisible();

    // 3. Verify category filter buttons are rendered
    const categoryButtons = page.locator('button:has-text("All"), button:has-text("Streetwear"), button:has-text("Minimalist")');
    const buttonCount = await categoryButtons.count();
    console.log(`Found ${buttonCount} category buttons`);
    expect(buttonCount).toBeGreaterThan(1);

    // 4. Take a screenshot of the shop page with the category selector and save to artifacts
    const artifactPathShop = path.join('test-results', '');
    await page.screenshot({ path: artifactPathShop, fullPage: true });
    console.log(`Saved screenshot to ${artifactPathShop}`);

    // 5. Test clicking on the "Streetwear" category filter
    console.log('Clicking Streetwear category filter...');
    const streetwearButton = page.locator('button:has-text("Streetwear")').first();
    await streetwearButton.click();
    await page.waitForTimeout(1000); // Wait for transition/filtering animation

    // Verify products are filtered
    const cards = page.locator('a[href^="/store/"]');
    const cardsCount = await cards.count();
    console.log(`Streetwear products count: ${cardsCount}`);
    expect(cardsCount).toBeGreaterThan(0);
  });

  test('Order Track Lookup page functionality', async ({ page }) => {
    // 1. Navigate to the track order lookup page
    console.log('Navigating to track page...');
    const response = await page.goto('/track', { waitUntil: 'networkidle', timeout: 30000 });
    expect(response?.status()).toBe(200);

    await page.waitForTimeout(1000);

    // 2. Verify track form elements are present
    const heading = page.locator('h1', { hasText: 'Track Your Order' });
    await expect(heading).toBeVisible();

    const input = page.locator('input[placeholder*="ALTAY-"]');
    await expect(input).toBeVisible();

    const submitBtn = page.locator('button[type="submit"]');
    await expect(submitBtn).toBeVisible();

    // 3. Capture screenshot of the track order page
    const artifactPathTrack = path.join('test-results', '');
    await page.screenshot({ path: artifactPathTrack });
    console.log(`Saved tracking lookup screenshot to ${artifactPathTrack}`);
  });
});
