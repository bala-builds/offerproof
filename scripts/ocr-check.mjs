import { analyze } from '../lib/analyze.js';
const ocr = `Nexolvance Technologies
11:42
TODAY
Hello Balamanikanta, this is Ritika Bhaskar from Nexolvance Technologies. Your profile is shortlisted for the Web Development Intern role (remote, 6 months, *15,000/month stipend). We have 2 seats left in this batch.

Before the interview, please complete the pre-screening:
1. Send your Aadhaar and PAN card copies along with your resume.
2. Pay the one-time seat confirmation fee of Rs 1,500 to my UPI ID ritika.nexolvance@ybl. It is refundable and adjusted in your first stipend.

Offer details: https://nexolvance.com/careers/web-dev-intern

Please confirm within 2 hours. The batch closes today at 6 PM and your seat will move to the waitlist after that.

You can also write to me at ritika.nexolvance.hr@gmail.com
Message
సందేశం రాయండి`;
const r = await analyze({ text: ocr, kind: 'screenshot' });
console.log('score', r.score, r.level, JSON.stringify(r.counts));
console.log('languages', JSON.stringify(r.languages));
console.log('stipend', JSON.stringify(r.extracted.stipend));
console.log('company', JSON.stringify(r.extracted.company), 'role', JSON.stringify(r.extracted.role));
console.log('warnings', r.findings.filter((f) => f.state === 'warning').map((f) => f.id).join(', '));
