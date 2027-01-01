import { listCases } from '../../../lib/store.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const cases = await listCases();
  return Response.json({ cases });
}
