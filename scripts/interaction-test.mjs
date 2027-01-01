import puppeteer from 'puppeteer-core';

const BASE = 'http://localhost:3000';
const which = process.argv[2] || 'all';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const errors = [];

async function newPage(width = 1440, height = 900) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200));
  });
  return page;
}

async function testPaste() {
  const page = await newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  const text = `Dear student, you are selected for the Data Analyst Intern role at Veyra Analytics.
Stipend Rs 22,000 per month. To confirm your seat pay a refundable registration fee of Rs 1,499 within 15 minutes.
UPI: veyra.payments@okaxis
Send your Aadhaar card photo and bank account number for salary setup.
If payment is not received your seat will be released to another candidate.
Regards, Deepak Rao, HR, veyraanalytics.hr@gmail.com`;
  await page.type('textarea', text, { delay: 1 });
  await page.screenshot({ path: '/downloads/it-1-form-filled.png' });
  await page.click('.form-actions .button');
  await page.waitForFunction(() => location.pathname.startsWith('/case/'), { timeout: 60000 });
  await new Promise((r) => setTimeout(r, 800));
  console.log('A: result url', page.url());
  await page.screenshot({ path: '/downloads/it-2-result-paste.png', fullPage: true });
  const verdict = await page.$eval('.verdict h1', (el) => el.textContent);
  const score = await page.$eval('.instrument .num', (el) => el.textContent);
  const linked = await page.$$eval('.linked-card', (els) => els.map((e) => e.textContent.slice(0, 60)));
  console.log('A: verdict', verdict, '| score', score, '| linked', linked.length, linked);
  await page.close();
}

async function testOcr() {
  const page = await newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  await page.click('.tabs .tab:nth-child(2)');
  await new Promise((r) => setTimeout(r, 300));
  const input = await page.$('input[type=file]');
  await input.uploadFile('/downloads/offerproof-ocr-test.png');
  console.log('B: uploaded, waiting for OCR');
  await page.waitForFunction(
    () => {
      const ta = document.querySelector('textarea');
      return ta && ta.value.trim().length > 30;
    },
    { timeout: 100000, polling: 500 },
  );
  const ocrText = await page.$eval('textarea', (el) => el.value);
  console.log('B: OCR text >>>', JSON.stringify(ocrText).slice(0, 600));
  await page.screenshot({ path: '/downloads/it-3-ocr-form.png', fullPage: true });
  await page.click('.form-actions .button');
  await page.waitForFunction(() => location.pathname.startsWith('/case/'), { timeout: 60000 });
  await new Promise((r) => setTimeout(r, 800));
  console.log('B: result url', page.url());
  await page.screenshot({ path: '/downloads/it-4-result-ocr.png', fullPage: true });
  const verdict = await page.$eval('.verdict h1', (el) => el.textContent);
  const rows = await page.$$eval('.details-table tr', (trs) =>
    trs.map((r) => [r.querySelector('th')?.textContent, r.querySelector('td')?.textContent]),
  );
  console.log('B: verdict', verdict);
  console.log('B: details', JSON.stringify(rows));
  await page.close();
}

async function testLink() {
  const page = await newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  await page.click('.tabs .tab:nth-child(4)');
  await new Promise((r) => setTimeout(r, 300));
  await page.type('input[type=url]', 'https://www.zoho.com/careers/', { delay: 1 });
  await page.click('.form-actions .button');
  await page.waitForFunction(() => location.pathname.startsWith('/case/'), { timeout: 90000 });
  await new Promise((r) => setTimeout(r, 800));
  console.log('C: result url', page.url());
  await page.screenshot({ path: '/downloads/it-5-result-link.png', fullPage: true });
  await page.close();
}

try {
  if (which === 'paste' || which === 'all') await testPaste();
  if (which === 'ocr' || which === 'all') await testOcr();
  if (which === 'link' || which === 'all') await testLink();
} catch (err) {
  console.log('TEST ERROR:', err.message);
}
console.log('errors:', JSON.stringify(errors.slice(0, 8), null, 1));
await browser.close();
