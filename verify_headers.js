import { chromium } from '@playwright/test';
import path from 'path';

const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:5173';

async function run() {
  const browser = await chromium.launch({ headless: true });
  
  // Desktop Screenshot
  {
    const page = await browser.newPage();
    await page.setViewportSize({ width: 1280, height: 800 });
    console.log('Navigating to desktop order page...');
    await page.goto(`${baseUrl}/order`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    const screenshotPath = path.resolve('test-results/desktop_header.png');
    await page.screenshot({ path: screenshotPath });
    console.log('Desktop screenshot saved to:', screenshotPath);
  }

  // Mobile Screenshot
  {
    const page = await browser.newPage();
    await page.setViewportSize({ width: 375, height: 812 });
    console.log('Navigating to mobile order page...');
    await page.goto(`${baseUrl}/order`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    const screenshotPath = path.resolve('test-results/mobile_header.png');
    await page.screenshot({ path: screenshotPath });
    console.log('Mobile screenshot saved to:', screenshotPath);
  }

  await browser.close();
}

run().catch(console.error);
