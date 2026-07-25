import { test, expect } from '@playwright/test';

test('verify customizer viewport scroll properties', async ({ page }) => {
  console.log('Navigating to customizer...');
  await page.goto('/order', { waitUntil: 'networkidle' });

  // 1. Verify body scroll settings
  const bodyScrollHeight = await page.evaluate(() => document.body.scrollHeight);
  const bodyClientHeight = await page.evaluate(() => document.body.clientHeight);
  const htmlScrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  const htmlClientHeight = await page.evaluate(() => document.documentElement.clientHeight);
  
  console.log(`Document Body: scrollHeight=${bodyScrollHeight}, clientHeight=${bodyClientHeight}`);
  console.log(`HTML Element: scrollHeight=${htmlScrollHeight}, clientHeight=${htmlClientHeight}`);

  // Test that scroll height does not exceed viewport client height (commented out because mobile is scrollable now)
  // expect(htmlScrollHeight).toBeLessThanOrEqual(htmlClientHeight + 10);
  // expect(bodyScrollHeight).toBeLessThanOrEqual(bodyClientHeight + 10);

  // 2. Capture screenshot to visually confirm single-view constraints
  const screenshotPath = 'test-results';
  await page.screenshot({ path: screenshotPath });
  console.log('Viewport screenshot saved successfully:', screenshotPath);

  // 3. Inspect DOM elements sizes
  const info = await page.evaluate(() => {
    const mainEl = document.querySelector('main');
    const configRoot = document.querySelector('[data-testid="configurator-root"]');
    const designerRoot = configRoot ? configRoot.querySelector('.mx-auto.flex-col') : null;
    
    // Find all elements under designerRoot
    const children = designerRoot ? Array.from(designerRoot.children) : [];
    
    const details = children.map((el, i) => {
      const rect = el.getBoundingClientRect();
      return {
        index: i,
        tagName: el.tagName,
        className: el.className,
        rect: {
          width: rect.width,
          height: rect.height,
          top: rect.top,
          bottom: rect.bottom
        },
        display: window.getComputedStyle(el).display,
        minHeight: window.getComputedStyle(el).minHeight,
        height: window.getComputedStyle(el).height,
        flex: window.getComputedStyle(el).flex
      };
    });
    
    return {
      main: mainEl ? { className: mainEl.className, height: mainEl.getBoundingClientRect().height } : null,
      designerRoot: designerRoot ? { className: designerRoot.className, height: designerRoot.getBoundingClientRect().height } : null,
      children: details
    };
  });
  console.log('DOM INSPECT:', JSON.stringify(info, null, 2));
});

test('verify gift page viewport scroll properties', async ({ page }) => {
  console.log('Navigating to gift page...');
  await page.goto('/gift', { waitUntil: 'networkidle' });

  // 1. Verify body scroll settings
  const bodyScrollHeight = await page.evaluate(() => document.body.scrollHeight);
  const bodyClientHeight = await page.evaluate(() => document.body.clientHeight);
  const htmlScrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  const htmlClientHeight = await page.evaluate(() => document.documentElement.clientHeight);
  
  console.log(`Gift Page - Document Body: scrollHeight=${bodyScrollHeight}, clientHeight=${bodyClientHeight}`);
  console.log(`Gift Page - HTML Element: scrollHeight=${htmlScrollHeight}, clientHeight=${htmlClientHeight}`);

  // 2. Capture screenshot to visually confirm single-view constraints
  const screenshotPath = 'test-results';
  await page.screenshot({ path: screenshotPath });
  console.log('Gift page viewport screenshot saved successfully:', screenshotPath);
});

