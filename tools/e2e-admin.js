/* Admin dashboard CRUD + storefront reflection check.
   Usage: node tools/e2e-admin.js [https://site/base] */
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.join(__dirname, '..');
const BASE = process.argv[2] || null;
const url = (p) => (BASE ? `${BASE.replace(/\/$/, '')}/${p}` : `file://${path.join(ROOT, p)}`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--disable-dev-shm-usage', '--hide-scrollbars']
  });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await page.setViewport({ width: 1280, height: 900 });
  const log = (...a) => console.log(...a);

  await page.goto(url('admin.html'), { waitUntil: 'load' });
  await page.waitForSelector('#loginView:not([hidden])');
  await page.type('#loginForm input[name="email"]', 'admin@sandweej.com');
  await page.type('#loginForm input[name="password"]', 'Admin@2026');
  await page.click('#loginForm button[type="submit"]');
  await page.waitForSelector('#dashView:not([hidden])', { timeout: 8000 });
  log('login ok');

  /* ---- create product ---- */
  await page.click('[data-tab="products"]');
  await page.click('[data-new="products"]');
  await page.waitForSelector('#editorModal:not([hidden])');
  await page.type('#f-name', 'ساندويتش اختبار');
  await page.$eval('#f-price', (e) => (e.value = ''));
  await page.type('#f-price', '4.25');
  await page.click('#editorForm button[type="submit"]');
  await wait(600);
  let rows = await page.$$eval('#productsTable tbody tr', (t) => t.map((x) => x.innerText));
  log('create product:', rows.some((r) => r.includes('ساندويتش اختبار')) ? 'ok' : 'FAIL', '| rows', rows.length);

  /* ---- validation: bad price ---- */
  await page.click('[data-new="products"]');
  await page.waitForSelector('#editorModal:not([hidden])');
  await page.type('#f-name', 'صنف بلا سعر');
  await page.$eval('#f-price', (e) => (e.value = '-5'));
  await page.click('#editorForm button[type="submit"]');
  await wait(400);
  const validation = await page.evaluate(() => {
    const n = document.querySelector('#editorMsg');
    return n && !n.hidden ? n.textContent.trim() : '';
  });
  log('validation:', validation || '(none)');
  await page.evaluate(() => document.querySelector('#editorModal').setAttribute('hidden', ''));

  /* ---- storefront shows it ---- */
  await page.goto(url('index.html'), { waitUntil: 'load' });
  await page.waitForSelector('.card');
  await page.evaluate(() => document.querySelector('.chip[data-cat="all"]').click());
  await wait(400);
  let names = await page.$$eval('.card-name', (e) => e.map((x) => x.textContent.trim()));
  log('storefront create visible:', names.includes('ساندويتش اختبار') ? 'ok' : 'FAIL', '| cards', names.length);

  /* ---- edit price ---- */
  await page.goto(url('admin.html'), { waitUntil: 'load' });
  await page.waitForSelector('#dashView:not([hidden])');
  await page.click('[data-tab="products"]');
  await wait(300);
  const idx = await page.$$eval('#productsTable tbody tr', (t) => t.findIndex((x) => x.innerText.includes('ساندويتش اختبار')));
  await page.evaluate((i) => document.querySelectorAll('#productsTable tbody tr')[i].querySelector('[data-edit]').click(), idx);
  await page.waitForSelector('#editorModal:not([hidden])');
  await page.$eval('#f-price', (e) => (e.value = ''));
  await page.type('#f-price', '6.750');
  await page.click('#editorForm button[type="submit"]');
  await wait(600);
  const edited = await page.$$eval('#productsTable tbody tr', (t) =>
    t.filter((x) => x.innerText.includes('ساندويتش اختبار')).map((x) => x.innerText.replace(/\s+/g, ' '))
  );
  log('edit price:', edited[0] && edited[0].includes('6.750') ? 'ok' : 'FAIL', '|', edited[0]);

  /* ---- settings ---- */
  await page.click('[data-tab="settings"]');
  await wait(200);
  await page.$eval('#settingsForm input[name="phone"]', (e) => (e.value = ''));
  await page.type('#settingsForm input[name="phone"]', '+965 2222 9090');
  await page.click('#settingsForm button[type="submit"]');
  await wait(600);
  await page.goto(url('index.html'), { waitUntil: 'load' });
  await page.waitForSelector('.card');
  const phone = await page.$eval('#footPhone', (n) => n.textContent.trim());
  log('settings on site:', phone === '+965 2222 9090' ? 'ok' : 'FAIL', '|', phone);
  /* The credit is plain text on purpose: given name only, no link, no surname. */
  const credit = await page.$eval('.foot-credit', (n) => n.textContent.replace(/\s+/g, ' ').trim());
  const creditHasLink = await page.$eval('.foot-credit', (n) => !!n.querySelector('a'));
  log('footer credit:', credit === 'تصميم وتطوير: عمر' && !creditHasLink ? 'ok' : 'FAIL', '|', credit, '| link:', creditHasLink);

  /* ---- delete with confirmation ---- */
  await page.goto(url('admin.html'), { waitUntil: 'load' });
  await page.waitForSelector('#dashView:not([hidden])');
  await page.click('[data-tab="products"]');
  await wait(300);
  const didx = await page.$$eval('#productsTable tbody tr', (t) => t.findIndex((x) => x.innerText.includes('ساندويتش اختبار')));
  await page.evaluate((i) => document.querySelectorAll('#productsTable tbody tr')[i].querySelector('[data-del]').click(), didx);
  await page.waitForSelector('#confirmModal:not([hidden])');
  const confirmText = await page.$eval('#confirmText', (n) => n.textContent.trim());
  log('confirm dialog:', confirmText.length > 10 ? 'ok' : 'FAIL');
  await page.click('#confirmDelete');
  await wait(700);
  rows = await page.$$eval('#productsTable tbody tr', (t) => t.map((x) => x.innerText));
  log('delete product:', rows.some((r) => r.includes('ساندويتش اختبار')) ? 'FAIL' : 'ok', '| rows', rows.length);

  await page.goto(url('index.html'), { waitUntil: 'load' });
  await page.waitForSelector('.card');
  await page.evaluate(() => document.querySelector('.chip[data-cat="all"]').click());
  await wait(400);
  names = await page.$$eval('.card-name', (e) => e.map((x) => x.textContent.trim()));
  log('storefront after delete:', names.includes('ساندويتش اختبار') ? 'FAIL still there' : 'ok');

  /* ---- review create ---- */
  await page.goto(url('admin.html'), { waitUntil: 'load' });
  await page.waitForSelector('#dashView:not([hidden])');
  await page.click('[data-tab="reviews"]');
  await wait(200);
  await page.click('[data-new="reviews"]');
  await page.waitForSelector('#editorModal:not([hidden])');
  await page.type('#f-name', 'زبون اختبار');
  await page.type('#f-text', 'تجربة من لوحة التحكم');
  await page.click('#editorForm button[type="submit"]');
  await wait(600);
  const revs = await page.$$eval('#reviewsTable tbody tr', (t) => t.map((x) => x.innerText));
  log('create review:', revs.some((r) => r.includes('زبون اختبار')) ? 'ok' : 'FAIL', '| reviews', revs.length);

  await page.screenshot({ path: path.join(ROOT, 'tools', 'shots', 'admin-crud.png'), fullPage: true });
  log('errors:', errs.length ? errs.slice(0, 3) : 'none');
  await browser.close();
})().catch((err) => {
  console.error('ADMIN E2E FAILED:', err.message);
  process.exit(1);
});
