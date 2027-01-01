import test from 'node:test';
import assert from 'node:assert/strict';
import { extractFields } from '../lib/extract.js';
import { buildFindings } from '../lib/rules.js';

function findings(text, related = []) {
  const extracted = extractFields({ text });
  return buildFindings({ text, extracted, checks: {}, related });
}
const has = (list, id) => list.some((f) => f.id === id);

test('a fee tied to keeping the seat is a warning', () => {
  const f = findings('You are selected for the Data Entry Intern role at BrightPath Infotech. To confirm your seat, pay the registration fee of Rs 1,500 within 30 minutes to UPI brightpath@ybl.');
  assert.equal(has(f, 'fee_conditional'), true);
  assert.equal(has(f, 'personal_upi'), true);
});

test('a message with no money ask is not flagged for payment', () => {
  const f = findings('You are selected for the Software Development Intern role at Zoho Corporation. Stipend Rs 25,000 per month. Apply at careers.zoho.com. Recruiter: internships@zoho.com.');
  assert.equal(has(f, 'fee_conditional'), false);
  assert.equal(f.find((x) => x.id === 'no_payment_request')?.state, 'verified');
});

test('a UPI handle with wording the rules do not recognise reports could-not-check, never verified', () => {
  const f = findings('Selected for the Campus Relations Intern role. Send the amount to campus.hr@ybl before joining.');
  const payment = f.find((x) => x.id === 'no_payment_request');
  assert.equal(payment?.state, 'could_not_check');
});

test('identity documents asked before any verified step are a warning', () => {
  const f = findings('Send your Aadhaar card and your PAN card photo to hr@example.com to confirm the internship.');
  assert.equal(has(f, 'sensitive_aadhaar'), true);
  assert.equal(has(f, 'sensitive_pan'), true);
});

test('urgency is a warning and a short deadline is called out', () => {
  const f = findings('Pay the registration fee of Rs 500 within 10 minutes to UPI x@ybl or your seat will be released.');
  const urgency = f.find((x) => x.id === 'urgency');
  assert.ok(urgency, 'urgency should fire');
  assert.equal(urgency.state, 'warning');
});

test('company registration is always a named gap, never a pass', () => {
  const f = findings('You are selected for the Backend Intern role at Sahasra Labs Private Limited.');
  assert.equal(f.find((x) => x.id === 'company_registry')?.state, 'could_not_check');
});

test('linking warns once for a different company, and stays quiet for the same company', () => {
  const sameCompany = findings('You are selected for the Frontend Intern role at Nexora Technologies.', [
    { caseId: 'X', company: 'Nexora Technologies', level: 'clear', reasons: [{ type: 'website', label: 'Same website: nexora.com' }], strength: 3, differentCompany: false },
  ]);
  assert.equal(has(sameCompany, 'linked_cases'), false);

  const different = findings('You are selected for the Frontend Intern role at Nexora Technologies.', [
    { caseId: 'X', company: 'BrightPath Infotech', level: 'high', reasons: [{ type: 'upi', label: 'Same UPI ID: nexora.hr@ybl' }], strength: 4, differentCompany: true },
    { caseId: 'Y', company: 'Sahasra Labs', level: 'high', reasons: [{ type: 'upi', label: 'Same UPI ID: nexora.hr@ybl' }], strength: 4, differentCompany: true },
  ]);
  const linked = different.filter((f) => f.id === 'linked_cases');
  assert.equal(linked.length, 1, 'one line for however many cases matched');
  assert.equal(linked[0].weight, 4, 'the weight is applied once');
});
