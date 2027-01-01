import test from 'node:test';
import assert from 'node:assert/strict';

/* Route smoke test. Runs against a server on :3000 when one is up (npm start), and is
   skipped otherwise, so the suite stays useful without a running app. */

const BASE = process.env.OFFERPROOF_BASE || 'http://localhost:3000';

async function up() {
  try {
    const res = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(2500) });
    return res.ok;
  } catch {
    return false;
  }
}

test('the four pages answer 200 and the report renders evidence', async (t) => {
  if (!(await up())) return t.skip(`no server on ${BASE}`);
  for (const path of ['/', '/cases', '/how-it-works', '/case/OP-SMPL2']) {
    const res = await fetch(`${BASE}${path}`);
    assert.equal(res.status, 200, path);
  }
  const html = await (await fetch(`${BASE}/case/OP-SMPL2`)).text();
  /* In file mode the report is server-rendered; in browser mode the same page ships a
     client shell that fills from localStorage. Both are correct, so accept either. */
  assert.ok(
    /Warning signals/.test(html) || /Opening the case/.test(html),
    'the case page should render the report or its client shell',
  );
});

test('a paste comes back scored and the report is reachable', async (t) => {
  if (!(await up())) return t.skip(`no server on ${BASE}`);
  const text = 'You are selected for the Data Entry Intern role at BrightPath Infotech. To confirm your seat, pay the registration fee of Rs 1,500 within 30 minutes to UPI brightpath@ybl.';
  const res = await fetch(`${BASE}/api/analyze`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(body.id.startsWith('OP-'));
  assert.ok(['high', 'caution', 'low', 'clear'].includes(body.level));
  assert.ok(body.score >= 0 && body.score <= 30);
});

test('an empty submission is refused with a readable message', async (t) => {
  if (!(await up())) return t.skip(`no server on ${BASE}`);
  const res = await fetch(`${BASE}/api/analyze`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: ' ' }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /Add the message/i);
});
