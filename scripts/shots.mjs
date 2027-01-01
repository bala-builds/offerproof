import puppeteer from 'puppeteer-core';

const BASE = 'http://localhost:3000';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

async function shot(path, file, { width = 1440, height = 900, full = true, wait = 600 } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.goto(BASE + path, { waitUntil: 'networkidle0', timeout: 45000 });
  await new Promise((r) => setTimeout(r, wait));
  await page.screenshot({ path: `/downloads/${file}`, fullPage: full });
  const metrics = await page.evaluate(() => ({
    h: document.documentElement.scrollHeight,
    w: document.documentElement.scrollWidth,
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
  }));
  console.log(file, JSON.stringify(metrics));
  await page.close();
}

await shot('/', 'op-home.png');
await shot('/case/OP-SMPL1', 'op-result-1.png');
await shot('/case/OP-SMPL2', 'op-result-2.png');
await shot('/case/OP-SMPL3', 'op-result-3.png');
await shot('/cases', 'op-cases.png');
await shot('/how-it-works', 'op-how.png');
await shot('/', 'op-mobile-home.png', { width: 390, height: 844 });
await shot('/case/OP-SMPL1', 'op-mobile-result.png', { width: 390, height: 844 });

await browser.close();
console.log('done');
