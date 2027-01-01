import test from 'node:test';
import assert from 'node:assert/strict';
import { stripChatChrome, restoreCurrency, cleanOcrText } from '../lib/ocr-text.js';
import { detectLanguages } from '../lib/text.js';
import { analyze } from '../lib/analyze.js';

const CAPTURE = `Nexolvance Technologies
11:42
TODAY
Hi, this is Ritika from Nexolvance Technologies. Stipend *15,000/month. Pay Rs 1,500 to UPI ritika.nexolvance@ybl within 2 hours.
Message
సందేశం రాయండి`;

test('chat chrome is not part of the message', () => {
  const clean = stripChatChrome(CAPTURE);
  assert.ok(!/11:42/.test(clean), 'clock removed');
  assert.ok(!/^TODAY$/m.test(clean), 'date header removed');
  assert.ok(!/Nexolvance Technologies\n/.test(clean), 'contact name removed');
  assert.ok(!/సందేశం/.test(clean), 'input placeholder removed');
  assert.match(clean, /Stipend/);
});

test('the rupee sign comes back', () => {
  assert.match(restoreCurrency('Stipend *15,000/month'), /₹15,000\/month/);
  assert.match(restoreCurrency('Pay Rs 1,500 today'), /Pay ₹1,500 today/);
  assert.match(restoreCurrency('fee of Rs. 900'), /₹900/);
});

test('one stray Telugu glyph is not a Telugu message', () => {
  assert.deepEqual(detectLanguages('This is an English message with one stray స glyph.'), ['English']);
  assert.deepEqual(detectLanguages('మీకు ఇంటర్న్షిప్ అవకాశం లభించింది. స్టైపెండ్ నెలకు రూ. 8,000.'), ['Telugu']);
  assert.deepEqual(
    detectLanguages('Your internship is confirmed. స్టైపెండ్ నెలకు రూ. 8,000 చెల్లించండి.'),
    ['English', 'Telugu'],
  );
});

test('an OCR capture of the demo message scores the same as the typed one', async () => {
  const typed = `Hello Balamanikanta, this is Ritika Bhaskar from Nexolvance Technologies. Your profile is shortlisted for the Web Development Intern role (remote, 6 months, ₹15,000/month stipend). We have 2 seats left in this batch.

Before the interview, please complete the pre-screening:
1. Send your Aadhaar and PAN card copies along with your resume.
2. Pay the one-time seat confirmation fee of ₹1,500 to my UPI ID ritika.nexolvance@ybl. It is refundable and adjusted in your first stipend.

Offer details: https://nexolvance.com/careers/web-dev-intern

Please confirm within 2 hours. The batch closes today at 6 PM and your seat will move to the waitlist after that.

You can also write to me at ritika.nexolvance.hr@gmail.com`;

  const ocr = `Nexolvance Technologies\n11:42\nTODAY\n${typed.replace('₹15,000', '*15,000').replace('₹1,500', 'Rs 1,500')}\nMessage\nసందేశం రాయండి`;

  const a = await analyze({ text: typed, kind: 'text' });
  const b = await analyze({ text: ocr, kind: 'screenshot' });

  assert.equal(b.score, a.score, 'same score from the screenshot as from the typed message');
  assert.deepEqual(b.counts, a.counts, 'same counts');
  assert.deepEqual(b.languages, ['English'], 'a Telugu input placeholder must not tag the message');
  assert.equal(b.extracted.stipend.label, '₹15,000 per month');
  assert.equal(b.extracted.stipend.amount, 15000);
});
