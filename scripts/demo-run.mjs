import fs from 'node:fs/promises';
import { analyze } from '../lib/analyze.js';

const text = await fs.readFile(process.argv[2], 'utf8');
const r = await analyze({ text });
console.log('SCORE', r.score, 'LEVEL', r.level, JSON.stringify(r.counts));
console.log('COMPANY', JSON.stringify(r.extracted.company), 'ROLE', JSON.stringify(r.extracted.role));
console.log('STIPEND', JSON.stringify(r.extracted.stipend), 'DEADLINE', JSON.stringify(r.extracted.deadline));
console.log('UPI', JSON.stringify(r.extracted.upiIds), 'EMAILS', JSON.stringify(r.extracted.emails), 'SITE', r.extracted.website);
console.log('PAYMENT', JSON.stringify(r.extracted.payment?.mentionsFee), 'negated', JSON.stringify(r.extracted.payment?.feeNegated), 'conditional', JSON.stringify(r.extracted.payment?.conditional), 'refundable', r.extracted.payment?.refundable);
console.log('SENSITIVE', JSON.stringify((r.extracted.sensitive || []).map((s) => s.id)));
for (const state of ['warning', 'verified', 'could_not_check']) {
  console.log(`--- ${state}`);
  for (const f of r.findings.filter((x) => x.state === state)) {
    console.log(`  ${f.id} (w${f.weight}): ${f.label}`);
  }
}
console.log('CHECKS', JSON.stringify(r.checks, null, 1).slice(0, 900));
console.log('AI', JSON.stringify(r.ai));
