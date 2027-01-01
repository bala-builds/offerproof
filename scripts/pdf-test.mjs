import puppeteer from 'puppeteer-core';

const BASE = 'http://localhost:3000';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

// 1. build a PDF offer letter with a real text layer
{
  const page = await browser.newPage();
  await page.setContent(`<html><body style="font-family: Georgia, serif; padding: 60px; line-height: 1.6;">
    <h1 style="font-size:26px;">Sahasra Labs Private Limited</h1>
    <p>Offer of Internship — Backend Developer Intern</p>
    <p>Dear Candidate,</p>
    <p>We are pleased to offer you the Backend Developer Intern position at Sahasra Labs Private Limited, Bengaluru.
    Stipend: Rs 20,000 per month. Duration: 4 months.</p>
    <p>To accept this offer, pay a security deposit of Rs 2,000 within 24 hours to UPI sahasra.hr@okicici.
    The deposit is refundable after joining.</p>
    <p>Send a copy of your PAN card and bank account number for payroll setup.</p>
    <p>Regards,<br/>Meera Iyer<br/>HR Manager<br/>meera.iyer@sahasralabs.in</p>
  </body></html>`);
  await page.pdf({ path: '/downloads/offerproof-test-letter.pdf', format: 'A4' });
  console.log('pdf written');
  await page.close();
}

// 2. upload it through the PDF tab
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000 });
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  await page.click('.tabs .tab:nth-child(3)');
  await new Promise((r) => setTimeout(r, 300));
  const input = await page.$('input[type=file]');
  await input.uploadFile('/downloads/offerproof-test-letter.pdf');
  await page.waitForFunction(
    () => {
      const ta = document.querySelector('textarea');
      return ta && ta.value.trim().length > 40;
    },
    { timeout: 40000, polling: 400 },
  );
  const text = await page.$eval('textarea', (el) => el.value);
  console.log('PDF text >>>', JSON.stringify(text).slice(0, 300));
  await page.screenshot({ path: '/downloads/it-6-pdf-form.png', fullPage: true });
  await page.click('.form-actions .button');
  await page.waitForFunction(() => location.pathname.startsWith('/case/'), { timeout: 60000 });
  await new Promise((r) => setTimeout(r, 800));
  console.log('PDF result', page.url());
  await page.screenshot({ path: '/downloads/it-7-result-pdf.png', fullPage: true });
  const verdict = await page.$eval('.verdict h1', (el) => el.textContent);
  const rows = await page.$$eval('.details-table tr', (trs) =>
    trs.map((r) => [r.querySelector('th')?.textContent, r.querySelector('td')?.textContent]),
  );
  console.log('PDF verdict', verdict, JSON.stringify(rows));
  await page.close();
}

// 3. company name only
{
  const res = await fetch(BASE + '/api/analyze', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'Nexora Technologies' }),
  });
  const data = await res.json();
  console.log('insufficient case', JSON.stringify(data));
}

await browser.close();
