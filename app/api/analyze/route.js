import { analyze } from '../../../lib/analyze.js';
import { isBrowserStore, listCases, saveCase } from '../../../lib/store.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const text = String(body.text || '').slice(0, 20000);
    if (text.trim().length < 2) {
      return Response.json({ error: 'Add the message, the offer letter or a link first.' }, { status: 400 });
    }
    const existing = isBrowserStore
      ? (Array.isArray(body.existing) ? body.existing.slice(0, 200) : [])
      : await listCases();
    const record = await analyze({
      text,
      company: String(body.company || '').slice(0, 120),
      website: String(body.website || '').slice(0, 300),
      kind: ['text', 'screenshot', 'pdf', 'link'].includes(body.kind) ? body.kind : 'text',
      existingCases: existing,
    });
    await saveCase(record);
    if (isBrowserStore) {
      return Response.json({ id: record.id, level: record.level, score: record.score, record });
    }
    return Response.json({ id: record.id, level: record.level, score: record.score });
  } catch (error) {
    console.error('analyze failed', error);
    return Response.json({ error: 'The check failed before it finished. Try again.' }, { status: 500 });
  }
}
