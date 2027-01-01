import puppeteer from 'puppeteer-core';
const id = process.argv[2];
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
await page.goto('http://localhost:3000/case/' + id, { waitUntil: 'networkidle0' });
const h = await page.evaluate(() => {
  const els = [...document.querySelectorAll('h2')];
  const t = els.find((e) => e.textContent.includes('What was verified'));
  if (!t) return null;
  t.scrollIntoView({ block: 'start' });
  return t.textContent;
});
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: '/downloads/op-verified-section.png' });
console.log('verified heading:', h);
const items = await page.$$eval('.finding', (els) => els.slice(0, 12).map((e) => e.textContent.replace(/\s+/g, ' ').slice(0, 90)));
console.log(JSON.stringify(items, null, 1));
await browser.close();
