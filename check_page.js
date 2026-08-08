const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  const logs = [];
  page.on('console', msg => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', err => logs.push(`[PAGE ERROR] ${err.message}`));

  try {
    await page.goto('https://the-circle-gold.vercel.app/dashboard/wall', { waitUntil: 'networkidle' });
    console.log("Navigated to /dashboard/wall. Note: If it redirected to /auth/sign-in, that's expected.");
    
    // We need to sign in first. Let's do it using UI
    if (page.url().includes('sign-in')) {
      console.log("Redirected to sign-in. Proceeding to sign in...");
      // In this app, we can maybe sign in by clicking select university, etc.
      // But wait! Is there a test account or do we need to sign up?
      // "use this link... not the localhost one"
      // Wait, can we bypass auth and check the console?
      console.log(logs.join('\n'));
    }

  } catch (err) {
    console.error("Script error:", err);
  } finally {
    await browser.close();
  }
})();
