import fs from 'node:fs/promises';
import { analyze } from '../lib/analyze.js';
import { SAMPLE_CASES } from '../lib/seed.js';

const out = [];
for (const seed of SAMPLE_CASES) {
  const record = await analyze({
    text: seed.text,
    company: seed.company,
    website: seed.website,
    kind: seed.kind,
    isSample: true,
    id: seed.id,
    createdAt: seed.createdAt,
    existingCases: out,
  });
  out.push(record);
  console.log(
    seed.id,
    record.level,
    record.score,
    'warnings=' + record.counts.warnings,
    'related=' + record.related.map((r) => `${r.company}(${r.reasons.map((x) => x.type).join('+')})`).join(' | '),
  );
}
await fs.mkdir('data', { recursive: true });
await fs.writeFile('data/seeds.json', JSON.stringify(out, null, 2));
console.log('wrote data/seeds.json');
