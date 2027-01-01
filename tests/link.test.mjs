import test from 'node:test';
import assert from 'node:assert/strict';
import { normCompany, findRelated } from '../lib/link.js';

test('a page-title suffix is not a second company', () => {
  assert.equal(normCompany('Zoho Corporation | Careers'), normCompany('Zoho Corporation'));
  assert.equal(normCompany('Nexora Technologies Pvt Ltd'), normCompany('NEXORA TECHNOLOGIES PRIVATE LIMITED'));
});

test('genuinely different companies stay different', () => {
  assert.notEqual(normCompany('Nexora Technologies'), normCompany('BrightPath Infotech Solutions'));
});

test('a case never links to itself', () => {
  const one = { id: 'A', text: 'pay the registration fee to UPI nexora.hr@ybl', extracted: { company: 'Nexora', upiIds: ['nexora.hr@ybl'], phones: [], emails: [] } };
  assert.deepEqual(findRelated(one, [one]), []);
});

test('the same UPI under a new company name links, with the different-company flag set', () => {
  const a = { id: 'A', text: 'x', extracted: { company: 'Nexora Technologies', upiIds: ['nexora.hr@ybl'], phones: [], emails: [] } };
  const b = { id: 'B', text: 'x', extracted: { company: 'BrightPath Infotech Solutions', upiIds: ['nexora.hr@ybl'], phones: [], emails: [] } };
  const rel = findRelated(a, [b]);
  assert.equal(rel.length, 1);
  assert.equal(rel[0].differentCompany, true);
});

test('the same UPI under the same company is a relation, not a different company', () => {
  const a = { id: 'A', text: 'x', extracted: { company: 'Zoho Corporation | Careers', upiIds: ['pay@zoho'], phones: [], emails: [] } };
  const b = { id: 'B', text: 'x', extracted: { company: 'Zoho Corporation', upiIds: ['pay@zoho'], phones: [], emails: [] } };
  const rel = findRelated(a, [b]);
  assert.equal(rel.length, 1);
  assert.equal(rel[0].differentCompany, false);
});
