import { extractFields } from '../lib/extract.js';
const cases = {
  nexora: 'Congratulations! You are selected for the Web Development Intern role at Nexora Technologies Pvt Ltd. Pay the registration fee of Rs 1,200 within 24 hours to UPI nexora.hr@ybl and send your Aadhaar card.',
  brightpath: 'Congratulations! You are selected for the Web Development Intern role at BrightPath Labs. Pay the registration fee of Rs 1,200 within 24 hours to UPI nexora.hr@ybl and send your Aadhaar card.',
  innovation: 'You are selected for the Backend Intern role at Innovation Labs Pvt Ltd. Pay the registration fee of Rs 900 within 48 hours.',
  cannot: 'We cannot process your application without the training fee of Rs 2,000. Pay to UPI train.hr@ybl.',
  genuine: 'There is no registration fee for this internship. Stipend Rs 15,000 per month. Apply at careers.zoho.com.',
  genuine2: 'No fee is charged at any stage. We never ask for money. Stipend Rs 12,000.',
};
for (const [k, text] of Object.entries(cases)) {
  const r = extractFields({ text });
  console.log(k.padEnd(12), 'mentionsFee=', r.payment.mentionsFee, 'feeNegated=', r.payment.feeNegated, '| company:', JSON.stringify(r.company));
}
