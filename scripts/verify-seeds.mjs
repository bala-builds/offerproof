import fs from 'node:fs/promises';
import { analyze } from '../lib/analyze.js';
import { SAMPLE_CASES } from '../lib/seed.js';

const stored = JSON.parse(await fs.readFile('data/seeds.json', 'utf8'));
const fresh = [];
for (const seed of SAMPLE_CASES) {
  const record = await analyze({
    text: seed.text,
    company: seed.company,
    website: seed.website,
    kind: seed.kind,
    isSample: true,
    id: seed.id,
    createdAt: seed.createdAt,
    existingCases: fresh,
  });
  fresh.push(record);
}

let ok = true;
const rows = fresh.map((r) => {
  const s = stored.find((x) => x.id === r.id);
  const same =
    s &&
    s.score === r.score &&
    s.level === r.level &&
    s.counts.warnings === r.counts.warnings &&
    s.counts.verified === r.counts.verified &&
    s.counts.unknown === r.counts.unknown;
  if (!same) ok = false;
  return {
    id: r.id,
    stored: s ? `${s.score}/${s.level} ${s.counts.warnings}w ${s.counts.verified}v ${s.counts.unknown}u` : 'missing',
    fresh: `${r.score}/${r.level} ${r.counts.warnings}w ${r.counts.verified}v ${r.counts.unknown}u`,
    match: same ? 'OK' : 'MISMATCH',
  };
});
console.table(rows);
console.log(ok ? 'ALL SEEDS MATCH THE ENGINE' : 'SEEDS OUT OF DATE');
process.exit(ok ? 0 : 1);
