export const TELUGU_RE = /[\u0C00-\u0C7F]/;
export const DEVANAGARI_RE = /[\u0900-\u097F]/;

/* A language counts only when there is a real amount of it. One stray glyph lifted from
   an input placeholder is not a Telugu message. */
export function detectLanguages(text = '') {
  const langs = [];
  const t = String(text);
  if (/[A-Za-z]{2,}/.test(t)) langs.push('English');
  const teluguChars = (t.match(/[\u0C00-\u0C7F]/g) || []).length;
  const teluguWords = (t.match(/[\u0C00-\u0C7F]{2,}/g) || []).length;
  if (teluguChars >= 8 && teluguWords >= 2) langs.push('Telugu');
  const devChars = (t.match(/[\u0900-\u097F]/g) || []).length;
  const devWords = (t.match(/[\u0900-\u097F]{2,}/g) || []).length;
  if (devChars >= 8 && devWords >= 2) langs.push('Hindi');
  return langs;
}

export function normalizeForCompare(text = '') {
  let t = String(text).toLowerCase();
  t = t.replace(/https?:\/\/\S+/g, ' urltoken ');
  t = t.replace(/\bwww\.\S+/g, ' urltoken ');
  t = t.replace(/[\w.+-]+@[\w-]+\.[a-z]{2,}/g, ' emailtoken ');
  t = t.replace(/(?:\+?91[\s-]?)?[6-9]\d{9}/g, ' phonetoken ');
  t = t.replace(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d+)?/gi, ' amounttoken ');
  t = t.replace(/\d[\d,.]*/g, ' numtoken ');
  t = t.replace(/[^\p{L}\s]+/gu, ' ');
  return t.replace(/\s+/g, ' ').trim();
}

export function shingles(text, n = 5) {
  const words = normalizeForCompare(text).split(' ').filter(Boolean);
  const out = new Set();
  if (!words.length) return out;
  if (words.length < n) {
    out.add(words.join(' '));
    return out;
  }
  for (let i = 0; i + n <= words.length; i += 1) out.add(words.slice(i, i + n).join(' '));
  return out;
}

export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  for (const x of small) if (large.has(x)) inter += 1;
  return inter / (a.size + b.size - inter);
}

export function templateSimilarity(a, b) {
  const shorter = Math.min(normalizeForCompare(a).split(' ').length, normalizeForCompare(b).split(' ').length);
  const n = shorter < 40 ? 3 : 5;
  return jaccard(shingles(a, n), shingles(b, n));
}

export function hostOf(url = '') {
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    return u.hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

export function normalizeUrl(url = '') {
  const raw = String(url).trim().replace(/[),.;]+$/, '');
  if (!raw) return '';
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

export function rootDomain(host = '') {
  const parts = String(host).toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  const twoLevel = [
    'co.in', 'co.uk', 'com.au', 'co.jp', 'org.in', 'net.in', 'ac.in', 'gov.in', 'edu.in', 'res.in',
    'com.br', 'co.za', 'ac.uk', 'gov.uk', 'edu.au', 'com.sg', 'edu.sg', 'co.nz', 'com.my',
  ];
  const last2 = parts.slice(-2).join('.');
  if (twoLevel.includes(last2)) return parts.slice(-3).join('.');
  return last2;
}

export function domainTokens(host = '') {
  const root = rootDomain(host);
  const label = root.split('.')[0] || '';
  return label
    .split(/[-_]/)
    .filter(
      (x) =>
        x &&
        x.length > 2 &&
        ![
          'www', 'careers', 'career', 'jobs', 'job', 'hr', 'official', 'apply', 'hiring', 'intern',
          'internships', 'edu', 'ac', 'gov', 'co', 'com', 'net', 'org', 'in', 'mail', 'email', 'the',
        ].includes(x),
    );
}

export function titleCase(s = '') {
  return s
    .split(/[\s-_]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

export function quoteContext(text = '', index = 0, length = 0, pad = 45) {
  const start = Math.max(0, index - pad);
  const end = Math.min(text.length, index + length + pad);
  let snip = text.slice(start, end).replace(/\s+/g, ' ').trim();
  if (start > 0) snip = `…${snip}`;
  if (end < text.length) snip = `${snip}…`;
  return snip;
}
