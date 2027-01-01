import puppeteer from 'puppeteer-core';
const BASE = 'http://localhost:3000';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
await page.goto(BASE + '/case/OP-SMPL2', { waitUntil: 'networkidle0' });
const stored = await page.evaluate(() => ({
  score: document.querySelector('.instrument .num')?.textContent.trim(),
  counts: [...document.querySelectorAll('.instrument .count')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
  verdict: document.querySelector('.verdict h1')?.textContent.trim(),
}));
console.log('stored sample', JSON.stringify(stored));
const clicked = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => /Run this again/i.test(b.textContent));
  if (!btn) return false;
  btn.click();
  return true;
});
if (!clicked) throw new Error('re-run button not found');
await page.waitForFunction(() => location.pathname.startsWith('/case/') && !location.pathname.endsWith('OP-SMPL2'), { timeout: 100000 });
await new Promise((r) => setTimeout(r, 1200));
const fresh = await page.evaluate(() => ({
  score: document.querySelector('.instrument .num')?.textContent.trim(),
  counts: [...document.querySelectorAll('.instrument .count')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
  verdict: document.querySelector('.verdict h1')?.textContent.trim(),
  url: location.pathname,
}));
console.log('fresh rerun  ', JSON.stringify(fresh));
const equal = stored.score === fresh.score && JSON.stringify(stored.counts) === JSON.stringify(fresh.counts) && stored.verdict === fresh.verdict;
console.log(equal ? 'ACCEPTANCE PASS: sample equals a fresh visitor run' : 'ACCEPTANCE FAIL');
await page.screenshot({ path: '/downloads/rerun-acceptance.png' });
await browser.close();
process.exit(equal ? 0 : 1);
