import { fetchPage } from '../../../lib/checks/website.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const url = String(body.url || '').trim();
    if (!url || !/\./.test(url)) {
      return Response.json({ error: 'Add a full website link.' }, { status: 400 });
    }
    const page = await fetchPage(url);
    if (!page.ok) {
      return Response.json({ error: `That page could not be opened: ${page.error || 'no response'}.` }, { status: 422 });
    }
    const text = [page.title, page.description, page.text].filter(Boolean).join('\n\n').slice(0, 14000);
    return Response.json({ text, finalUrl: page.finalUrl, title: page.title });
  } catch (error) {
    console.error('link fetch failed', error);
    return Response.json({ error: 'That link could not be read.' }, { status: 500 });
  }
}
