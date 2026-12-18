/* Verifies the data layer against a running API: window.API_BASE is set, the page
   renders products from the API, and a checkout lands in MongoDB.
   Run: node tools/e2e-api.js http://127.0.0.1:4100
*/
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const BASE = process.argv[2] || 'http://127.0.0.1:4100';
const PUBLIC = path.join(__dirname, '..', 'public');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files']
  });
  const html = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
  const testFile = path.join(PUBLIC, 'index.api-test.html');
  fs.writeFileSync(testFile, html.replace("window.API_BASE = '';", "window.API_BASE = '" + BASE + "';"));

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push('FAILED ' + r.url()));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await page.goto(`file://${testFile}`, { waitUntil: 'load' });
  await page.waitForSelector('.card', { timeout: 15000 });
  const mode = await page.evaluate(() => window.SANDWEEJ_STORE.mode);
  const first = await page.evaluate(() => ({
    name: document.querySelector('.card-name').textContent,
    price: document.querySelector('.price').textContent.trim()
  }));
  console.log('mode:', mode, '| first card from API:', JSON.stringify(first));

  // checkout through the API
  await page.evaluate(() => document.querySelector('.card .add').click());
  await page.evaluate(() => document.querySelector('#cartBtn').click());
  await page.waitForSelector('#cartDrawer.open');
  await page.evaluate(() => document.querySelector('#checkoutBtn').click());
  await page.waitForSelector('#checkoutModal:not([hidden])');
  await page.type('input[name="name"]', 'طلب عبر API');
  await page.type('input[name="phone"]', '90007777');
  await page.type('textarea[name="address"]', 'بيان، شارع ٤');
  await page.evaluate(() => document.querySelector('#checkoutForm button[type="submit"]').click());
  await page.waitForSelector('#doneModal:not([hidden])', { timeout: 10000 });
  const orderNumber = await page.$eval('#doneNumber', (n) => n.textContent.trim());
  console.log('order placed via API:', orderNumber);
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
  fs.unlinkSync(testFile);

  // confirm it exists in the API
  const login = await fetch(`${BASE}/api/sandweej/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@sandweej.com', password: 'Admin@2026' })
  }).then((r) => r.json());
  const orders = await fetch(`${BASE}/api/sandweej/admin/orders`, {
    headers: { Authorization: `Bearer ${login.token}` }
  }).then((r) => r.json());
  const found = orders.find((o) => o.orderNumber === orderNumber);
  console.log('order visible in API/admin:', Boolean(found), found ? `total ${found.total}` : '');
})().catch((err) => {
  console.error('API E2E FAILED:', err.message);
  process.exit(1);
});
