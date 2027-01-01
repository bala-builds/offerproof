import puppeteer from 'puppeteer-core';
const BASE = 'http://localhost:3000';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
async function runLink() {
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  await page.click('.tabs .tab:nth-child(4)');
  await new Promise((r) => setTimeout(r, 400));
  await page.type('input[type=url]', 'https://www.zoho.com/careers/', { delay: 1 });
  await page.click('.form-actions .button');
  await page.waitForFunction(() => location.pathname.startsWith('/case/'), { timeout: 110000 });
  await new Promise((r) => setTimeout(r, 800));
  return page.url();
}
const first = await runLink();
console.log('first', first, await page.$eval('.verdict h1', (e) => e.textContent.trim()));
const second = await runLink();
console.log('second', second);
console.log('verdict', await page.$eval('.verdict h1', (e) => e.textContent.trim()));
console.log('readout', await page.$eval('.instrument .readout', (e) => e.textContent.replace(/\s+/g, ' ').trim()));
console.log('counts', await page.$$eval('.instrument .count', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim())));
console.log('sidebar', await page.$$eval('.panel h3', (els) => els.map((e) => e.textContent.trim())));
console.log('related', await page.$$eval('.linked-card', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').slice(0, 120))));
console.log('findings', await page.$$eval('.finding', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').slice(0, 80))));
await page.screenshot({ path: '/downloads/op-fix-zoho2.png' });
await browser.close();
