import { extractFields } from '../lib/extract.js';
const cases = [
  'Congratulations! You are selected for the Web Development Intern role at Nexora Technologies Pvt Ltd. Pay the registration fee of Rs 1,200 within 24 hours to UPI nexora.hr@ybl and send your Aadhaar card.',
  'You have been selected for the Data Entry Intern role at BrightPath Infotech Solutions. To confirm your seat, pay Rs 1,500 within 30 minutes.',
  'Dear Candidate, We are pleased to offer you the Backend Developer Intern position at Sahasra Labs Private Limited, Bengaluru. Stipend Rs 18,000 per month.',
  'From: Sri Venkateswara Institute of Technology and Management Sciences <hr@srims.edu.in>',
];
for (const t of cases) {
  const r = extractFields({ text: t });
  console.log(JSON.stringify(r.company), '|', JSON.stringify(r.role));
}
