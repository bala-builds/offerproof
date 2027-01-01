import puppeteer from 'puppeteer-core';
const BASE = 'http://localhost:3000';
const out = [];
async function newPage(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000 });
  return page;
}
async function ocrPath(browser, file, label, shot) {
  const page = await newPage(browser);
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  await page.click('.tabs .tab:nth-child(2)');
  await new Promise((r) => setTimeout(r, 400));
  const input = await page.$('input[type=file]');
  await input.uploadFile(file);
  await page.waitForFunction(
    () => { const ta = document.querySelector('textarea'); return ta && ta.value.trim().length > 25; },
    { timeout: 110000, polling: 500 },
  );
  const text = await page.$eval('textarea', (el) => el.value);
  await page.click('.form-actions .button');
  await page.waitForFunction(() => location.pathname.startsWith('/case/'), { timeout: 90000 });
  await new Promise((r) => setTimeout(r, 700));
  const verdict = await page.$eval('.verdict h1', (e) => e.textContent.trim());
  const eyebrow = await page.$eval('.subject', (e) => e.textContent.trim());
  await page.screenshot({ path: shot, fullPage: false });
  out.push({ path: label, url: page.url(), verdict, eyebrow, text: text.slice(0, 200).replace(/\n/g, ' | ') });
  await page.close();
}
async function pdfPath(browser, file, shot) {
  const page = await newPage(browser);
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  await page.click('.tabs .tab:nth-child(3)');
  await new Promise((r) => setTimeout(r, 400));
  const input = await page.$('input[type=file]');
  await input.uploadFile(file);
  await page.waitForFunction(
    () => { const ta = document.querySelector('textarea'); return ta && ta.value.trim().length > 40; },
    { timeout: 60000, polling: 500 },
  );
  const text = await page.$eval('textarea', (el) => el.value);
  await page.click('.form-actions .button');
  await page.waitForFunction(() => location.pathname.startsWith('/case/'), { timeout: 90000 });
  await new Promise((r) => setTimeout(r, 700));
  const verdict = await page.$eval('.verdict h1', (e) => e.textContent.trim());
  const eyebrow = await page.$eval('.subject', (e) => e.textContent.trim());
  await page.screenshot({ path: shot, fullPage: false });
  out.push({ path: 'pdf', url: page.url(), verdict, eyebrow, text: text.slice(0, 200).replace(/\n/g, ' | ') });
  await page.close();
}
async function linkPath(browser, url, shot) {
  const page = await newPage(browser);
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  await page.click('.tabs .tab:nth-child(4)');
  await new Promise((r) => setTimeout(r, 400));
  await page.type('input[type=url]', url, { delay: 1 });
  await page.click('.form-actions .button');
  await page.waitForFunction(() => location.pathname.startsWith('/case/'), { timeout: 110000 });
  await new Promise((r) => setTimeout(r, 700));
  const verdict = await page.$eval('.verdict h1', (e) => e.textContent.trim());
  const eyebrow = await page.$eval('.subject', (e) => e.textContent.trim());
  await page.screenshot({ path: shot, fullPage: false });
  out.push({ path: 'link ' + url, url: page.url(), verdict, eyebrow, text: '' });
  await page.close();
}
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
try {
  await ocrPath(browser, '/downloads/intake-en-screenshot.png', 'ocr-en', '/downloads/intake-ocr-en.png');
  await ocrPath(browser, '/downloads/offerproof-ocr-test.png', 'ocr-te', '/downloads/intake-ocr-te.png');
  await pdfPath(browser, '/downloads/sample-offer-letter.pdf', '/downloads/intake-pdf.png');
  await linkPath(browser, 'https://www.zoho.com/careers/', '/downloads/intake-link.png');
} finally {
  await browser.close();
}
// log check
const logPage = await (await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] })).newPage();
await logPage.setViewport({ width: 1440, height: 1000 });
await logPage.goto(BASE + '/cases', { waitUntil: 'networkidle0' });
const rows = await logPage.$$eval('a', (as) => as.map((a) => a.textContent.replace(/\s+/g, ' ').trim()).filter((t) => t.length > 20).slice(0, 12));
await logPage.screenshot({ path: '/downloads/intake-log.png', fullPage: false });
console.log(JSON.stringify({ results: out, log: rows }, null, 1));
await logPage.browser().close();
