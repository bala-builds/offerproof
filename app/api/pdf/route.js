export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!file || typeof file === 'string') {
      return Response.json({ error: 'No PDF was uploaded.' }, { status: 400 });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.byteLength > 15 * 1024 * 1024) {
      return Response.json({ error: 'That PDF is larger than 15 MB.' }, { status: 400 });
    }
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const doc = await pdfjs.getDocument({
      data: bytes,
      isEvalSupported: false,
      useSystemFonts: true,
      disableFontFace: true,
    }).promise;

    const pages = Math.min(doc.numPages, 6);
    const chunks = [];
    for (let i = 1; i <= pages; i += 1) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const line = content.items.map((item) => item.str).join(' ');
      chunks.push(line);
    }
    const text = chunks.join('\n\n').replace(/[ \t]{2,}/g, ' ').trim();
    if (text.replace(/\s/g, '').length < 40) {
      return Response.json(
        {
          error:
            'This PDF has no text layer, so it is a scan. Upload a screenshot of it instead and OCR will read it.',
        },
        { status: 422 },
      );
    }
    return Response.json({ text: text.slice(0, 20000), pages: doc.numPages });
  } catch (error) {
    console.error('pdf extract failed', error);
    return Response.json({ error: 'That PDF could not be read.' }, { status: 500 });
  }
}
