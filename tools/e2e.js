/* Local end-to-end check: renders the site, buys something, then finds it in the admin.
   Run: node tools/e2e.js [baseUrl]   (default: file://<repo>/public/index.html)
*/
const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer-core');

const REPO = path.join(__dirname, '..');
const PUBLIC = REPO;
const OUT = path.join(REPO, 'tools', 'shots');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

// pass a deployed URL as argv[2] to run the same checks against the live site
const BASE = process.argv[2] || null;
const pageUrl = (p) => (BASE ? `${BASE.replace(/\/$/, '')}/${p}` : `file://${path.join(PUBLIC, p)}`);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-gpu',
      '--allow-file-access-from-files',
      '--hide-scrollbars',
      '--font-render-hinting=none',
      '--proxy-bypass-list=<-loopback>'
    ]
  });

  const log = (...a) => console.log(...a);
  console.log('target:', BASE || 'file:// local build');
  const errors = [];

  const page = await browser.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

  // ---------- desktop ----------
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
  await page.goto(pageUrl('index.html'), { waitUntil: 'load' });
  await page.waitForSelector('.card', { timeout: 10000 });
  await page.evaluate(async () => {
    await new Promise((resolve) => {
      const imgs = [...document.images];
      let left = imgs.filter((i) => !i.complete).length;
      if (!left) return resolve();
      imgs.forEach((i) => i.addEventListener('load', () => { left -= 1; if (left <= 0) resolve(); }));
      setTimeout(resolve, 4000);
    });
  });
  await new Promise((r) => setTimeout(r, 500));

  const counts = await page.evaluate(() => ({
    products: document.querySelectorAll('.card').length,
    sides: document.querySelectorAll('.round').length,
    reviews: document.querySelectorAll('.rev').length,
    chips: document.querySelectorAll('.chip').length,
    branches: document.querySelectorAll('#footBranches li').length,
    facts: [...document.querySelectorAll('.hero-facts b')].map((n) => n.textContent),
    firstName: document.querySelector('.card-name') && document.querySelector('.card-name').textContent,
    firstPrice: document.querySelector('.price') && document.querySelector('.price').textContent.trim()
  }));
  log('desktop counts:', JSON.stringify(counts));

  await page.screenshot({ path: path.join(OUT, 'desktop-full.png'), fullPage: true });
  await page.screenshot({ path: path.join(OUT, 'desktop-hero.png') });

  // ---------- add to cart + checkout ----------
  await page.click('.card .add');
  await page.click('.card:nth-child(2) .add');
  await page.click('.round[data-add]');
  const cartCount = await page.$eval('#cartCount', (n) => n.textContent);
  log('cart count after adds:', cartCount);

  await page.click('#cartBtn');
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: path.join(OUT, 'cart.png') });

  const cartTotal = await page.$eval('#cartTotal', (n) => n.textContent);
  await page.click('#checkoutBtn');
  await page.waitForSelector('#checkoutModal:not([hidden])', { timeout: 5000 });
  await page.type('input[name="name"]', 'مريم الصالح');
  await page.type('input[name="phone"]', '95551234');
  await page.select('#areaSelect', 'حولي');
  await page.type('textarea[name="address"]', 'شارع ابن خلدون، بناية ٢٢، الدور ٢');
  await page.screenshot({ path: path.join(OUT, 'checkout.png') });
  await page.click('#checkoutForm button[type="submit"]');
  await page.waitForSelector('#doneModal:not([hidden])', { timeout: 5000 });
  const orderNumber = await page.$eval('#doneNumber', (n) => n.textContent);
  log('order placed:', orderNumber, 'cart total was', cartTotal);
  await page.screenshot({ path: path.join(OUT, 'done.png') });

  // ---------- customer login ----------
  await page.click('[data-close="doneModal"]');
  await page.click('#userBtn');
  await page.waitForSelector('#authModal:not([hidden])');
  await page.type('#authForm input[name="email"]', 'demo@sandweej.com');
  await page.type('#authForm input[name="password"]', 'Demo@2026');
  await page.click('#authSubmit');
  await new Promise((r) => setTimeout(r, 500));
  const signedIn = await page.$eval('#authSignedIn', (n) => !n.hidden);
  const authName = await page.$eval('#authName', (n) => n.textContent);
  log('customer login:', signedIn, authName);
  await page.screenshot({ path: path.join(OUT, 'auth.png') });
  await page.click('#myOrdersBtn');
  await new Promise((r) => setTimeout(r, 400));
  const myOrders = await page.$$eval('.my-order', (rows) => rows.map((r) => r.textContent.trim()));
  log('my orders:', JSON.stringify(myOrders));

  // ---------- mobile ----------
  const mobile = await browser.newPage();
  mobile.on('pageerror', (err) => errors.push(`mobile pageerror: ${err.message}`));
  await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await mobile.goto(pageUrl('index.html'), { waitUntil: 'load' });
  await mobile.waitForSelector('.card');
  await mobile.evaluate(async () => {
    await new Promise((resolve) => {
      const imgs = [...document.images];
      let left = imgs.filter((i) => !i.complete).length;
      if (!left) return resolve();
      imgs.forEach((i) => i.addEventListener('load', () => { left -= 1; if (left <= 0) resolve(); }));
      setTimeout(resolve, 4000);
    });
  });
  await new Promise((r) => setTimeout(r, 500));
  await mobile.screenshot({ path: path.join(OUT, 'mobile-full.png'), fullPage: true });
  const overflow = await mobile.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  log('mobile horizontal overflow px:', overflow);

  // ---------- admin ----------
  const admin = await browser.newPage();
  admin.on('pageerror', (err) => errors.push(`admin pageerror: ${err.message}`));
  admin.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`admin console: ${msg.text()}`);
  });
  await admin.setViewport({ width: 1280, height: 1000 });
  await admin.goto(pageUrl('admin.html'), { waitUntil: 'load' });
  await admin.waitForSelector('#loginView:not([hidden])');
  await admin.screenshot({ path: path.join(OUT, 'admin-login.png') });

  // wrong password first
  await admin.type('#loginForm input[name="email"]', 'admin@sandweej.com');
  await admin.type('#loginForm input[name="password"]', 'wrong-pass');
  await admin.click('#loginForm button[type="submit"]');
  await new Promise((r) => setTimeout(r, 400));
  const loginError = await admin.$eval('#loginError', (n) => (n.hidden ? '' : n.textContent));
  log('admin wrong password error:', loginError);

  await admin.$eval('#loginForm input[name="password"]', (n) => (n.value = ''));
  await admin.type('#loginForm input[name="password"]', 'Admin@2026');
  await admin.click('#loginForm button[type="submit"]');
  await admin.waitForSelector('#dashView:not([hidden])', { timeout: 5000 });
  await new Promise((r) => setTimeout(r, 500));
  const adminStats = await admin.$$eval('.stat', (cards) => cards.map((c) => c.textContent.trim()));
  const orderRows = await admin.$$eval('#ordersTable tbody tr', (rows) =>
    rows.map((r) => r.innerText.replace(/\s+/g, ' ').trim())
  );
  log('admin stats:', JSON.stringify(adminStats));
  log('admin sees order:', orderRows.some((r) => r.includes(orderNumber)), 'rows:', orderRows.length);
  log('admin first row:', orderRows[0]);
  await admin.screenshot({ path: path.join(OUT, 'admin-orders.png'), fullPage: true });

  // change status
  await admin.select('#ordersTable tbody tr:first-child .status-select', 'preparing');
  await new Promise((r) => setTimeout(r, 400));
  const statusAfter = await admin.$eval('#ordersTable tbody tr:first-child .status-select', (n) => n.value);
  log('status update ->', statusAfter);

  // other tabs
  await admin.click('[data-tab="products"]');
  await new Promise((r) => setTimeout(r, 300));
  await admin.screenshot({ path: path.join(OUT, 'admin-products.png'), fullPage: true });
  await admin.click('[data-tab="messages"]');
  await new Promise((r) => setTimeout(r, 300));
  await admin.screenshot({ path: path.join(OUT, 'admin-messages.png'), fullPage: true });

  log('errors:', errors.length ? JSON.stringify(errors, null, 1) : 'none');
  await browser.close();
})().catch((err) => {
  console.error('E2E FAILED:', err.message);
  process.exit(1);
});
