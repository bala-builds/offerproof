import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { analyze } from '../lib/analyze.js';
import { SAMPLE_CASES } from '../lib/seed.js';

/* The acceptance test for the sample cases: what is stored must equal a fresh run of
   the same text through the same engine. If a rule changes, this fails until the seeds
   are regenerated with `npm run seeds`. */

test('every stored seed equals a fresh run', async () => {
  const stored = JSON.parse(await fs.readFile(new URL('../data/seeds.json', import.meta.url), 'utf8'));
  const fresh = [];
  for (const seed of SAMPLE_CASES) {
    fresh.push(
      await analyze({
        text: seed.text,
        company: seed.company,
        website: seed.website,
        kind: seed.kind,
        isSample: true,
        id: seed.id,
        createdAt: seed.createdAt,
        existingCases: fresh,
      }),
    );
  }
  assert.equal(fresh.length, stored.length);
  for (const r of fresh) {
    const s = stored.find((x) => x.id === r.id);
    assert.ok(s, `${r.id} missing from data/seeds.json`);
    assert.equal(s.score, r.score, `${r.id} score`);
    assert.equal(s.level, r.level, `${r.id} level`);
    assert.deepEqual(s.counts, r.counts, `${r.id} counts`);
  }
});

test('the samples still tell the deck story: two share a UPI ID, one is clean', async () => {
  const stored = JSON.parse(await fs.readFile(new URL('../data/seeds.json', import.meta.url), 'utf8'));
  const withUpi = stored.filter((c) => (c.extracted?.upiIds || []).length);
  assert.equal(withUpi.length, 2);
  assert.equal(new Set(withUpi.map((c) => c.extracted.upiIds[0])).size, 1, 'the two share one handle');
  const clear = stored.filter((c) => c.level === 'clear');
  assert.equal(clear.length, 1);
  assert.ok(stored.every((c) => c.isSample));
});
