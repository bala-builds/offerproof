import test from 'node:test';
import assert from 'node:assert/strict';
import { extractFields } from '../lib/extract.js';

const FEE_MSG = (company) =>
  `Congratulations! You are selected for the Web Development Intern role at ${company}. Pay the registration fee of Rs 1,200 within 24 hours to UPI nexora.hr@ybl and send your Aadhaar card.`;

test('a fee demand is not read as a waiver when the company name contains "no"', () => {
  for (const company of ['Nexora Technologies Pvt Ltd', 'Innovation Labs', 'Cannot Systems']) {
    const r = extractFields({ text: FEE_MSG(company) });
    assert.equal(r.payment.mentionsFee, true, `${company} should mention a fee`);
    assert.equal(r.payment.feeNegated, false, `${company} must not be treated as a fee waiver`);
  }
});

test('a genuine waiver is still recognised', () => {
  for (const text of [
    'There is no registration fee for this internship. Stipend Rs 15,000 per month.',
    'No fee is charged at any stage. We never ask for money.',
    'This internship is free of cost and we do not charge anything.',
  ]) {
    const r = extractFields({ text });
    assert.equal(r.payment.feeNegated, true, `should be a waiver: ${text}`);
  }
});

test('"without the training fee" is a demand, not a waiver', () => {
  const r = extractFields({ text: 'We cannot process your application without the training fee of Rs 2,000. Pay to UPI train.hr@ybl.' });
  assert.equal(r.payment.feeNegated, false);
});

test('Telugu payment wording is a fee demand', () => {
  const r = extractFields({
    text: 'మీకు ఇంటర్న్షిప్ అవకాశం లభించింది. సీటు ఖరారు చేసుకోవడానికి 24 గంటల్లో రూ. 500 చెల్లించండి. UPI: campus.hr@ybl',
  });
  assert.equal(r.payment.mentionsFee, true);
  assert.deepEqual(r.upiIds, ['campus.hr@ybl']);
  assert.equal(r.deadline.minutes, 1440);
});

test('company names survive a line wrap and a page-title suffix', () => {
  const wrapped = extractFields({ text: 'You have been selected for the Web Development Intern position at Nexora\nTechnologies Pvt Ltd, Bengaluru. Stipend Rs 25,000.' });
  assert.equal(wrapped.company, 'Nexora Technologies Pvt Ltd');
  const title = extractFields({ text: 'Zoho Corporation | Careers\nExplore job openings at Zoho.' , website: 'https://www.zoho.com/careers/' });
  assert.equal(title.company, 'Zoho Corporation');
});

test('company name stops at the next sentence', () => {
  const r = extractFields({ text: FEE_MSG('Nexora Technologies Pvt Ltd') });
  assert.equal(r.company, 'Nexora Technologies Pvt Ltd');
});

test('the role is not taken out of an email address', () => {
  const r = extractFields({ text: 'From: Sri Venkateswara Institute <hr@srims.edu.in>\nSubject: Internship Offer - Campus Relations Intern\nYou have been selected for the Campus Relations Intern position at Sri Venkateswara Institute of Technology.' });
  assert.match(r.role, /Campus Relations Intern/);
  assert.equal(r.company, 'Sri Venkateswara Institute of Technology');
});

test('a company name stops at the sentence and does not take the next clause', () => {
  const r = extractFields({ text: 'Hi, this is Meera from Sahasra Labs. You are picked for the Backend Intern role.' });
  assert.equal(r.company, 'Sahasra Labs');
  assert.equal(r.role, 'Backend Intern');
});

test('a legal suffix keeps its abbreviation but not the next sentence', () => {
  const r = extractFields({ text: 'Acme Pvt. Ltd. is hiring. You are chosen for the QA Intern role.' });
  assert.match(r.company, /^Acme Pvt\. Ltd\.?$/);
  assert.equal(r.role, 'QA Intern');
});

test('the role is not prefixed with the intro words', () => {
  const r = extractFields({ text: 'You are selected for the Backend Intern role at Sahasra Labs Private Limited.' });
  assert.equal(r.role, 'Backend Intern');
});
