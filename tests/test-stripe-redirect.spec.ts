import { test, expect } from '@playwright/test';

test('Verify Live Stripe Checkout Redirect', async ({ page }) => {
  // 1. Go to the live production site
  await page.goto('http://localhost:5173/store', { waitUntil: 'networkidle' });

  // 2. Click the first product link/card
  const firstProduct = page.locator('a[href^="/store/"]').first();
  await firstProduct.waitFor({ state: 'visible' });
  await firstProduct.click();

  // 3. Wait for the product page to load and click Add to Cart
  const addToCartBtn = page.locator('button:has-text("Add")').first();
  await addToCartBtn.waitFor({ state: 'visible' });
  await addToCartBtn.click();

  // 4. Open the cart drawer
  const cartIcon = page.locator('button:has-text("Cart"), button[aria-label*="Cart"], .cart-button, [data-testid="cart-button"]').first();
  if (await cartIcon.isVisible()) {
      await cartIcon.click();
  }

  // 5. Click Checkout
  const checkoutBtn = page.locator('button:has-text("Checkout")').first();
  await checkoutBtn.waitFor({ state: 'visible' });
  
  // Start waiting for navigation BEFORE clicking
  const navigationPromise = page.waitForNavigation({ url: /.*checkout\.stripe\.com.*/, timeout: 15000 }).catch(() => null);
  await checkoutBtn.click();
  
  const response = await navigationPromise;
  
  // 6. Verify we landed on Stripe
  const url = page.url();
  console.log('Redirected to URL:', url);
  expect(url).toContain('checkout.stripe.com');
  console.log('✅ Successfully redirected to Stripe Live Checkout!');
});
