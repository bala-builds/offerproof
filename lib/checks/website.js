import { normalizeUrl, hostOf } from '../text.js';

const UA = 'Mozilla/5.0 (compatible; OfferProof/0.1; +internship-offer-check)';

function stripHtml(html = '') {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function collectLinks(html = '', base = '') {
  const links = [];
  const re = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]{0,200}?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const href = m[1];
    const text = stripHtml(m[2]).slice(0, 80);
    try {
      links.push({ url: new URL(href, base).toString(), text });
    } catch {
      /* ignore malformed links */
    }
  }
  return links;
}

export async function fetchPage(rawUrl, { timeout = 9000 } = {}) {
  const url = normalizeUrl(rawUrl);
  if (!url) return { ok: false, error: 'no url', url };
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml' },
      signal: AbortSignal.timeout(timeout),
      cache: 'no-store',
    });
    const raw = await res.text();
    const html = raw.slice(0, 600000);
    const title = stripHtml((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').slice(0, 160);
    const description = stripHtml(
      (html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i) || [])[1] || '',
    ).slice(0, 300);
    const text = stripHtml(html).slice(0, 40000);
    const links = collectLinks(html, res.url);
    return {
      ok: res.ok,
      status: res.status,
      url,
      finalUrl: res.url,
      finalHost: hostOf(res.url),
      host: hostOf(url),
      redirected: hostOf(res.url) !== hostOf(url),
      title,
      description,
      text,
      links,
      error: res.ok ? null : `HTTP ${res.status}`,
    };
  } catch (err) {
    const code = err?.cause?.code || err?.code || '';
    let reason = err?.message || 'the request failed';
    if (err?.name === 'TimeoutError') reason = 'the site did not respond within 9 seconds';
    else if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') reason = 'the domain name does not exist';
    else if (code === 'ECONNREFUSED') reason = 'the server refused the connection';
    else if (code === 'CERT_HAS_EXPIRED') reason = 'the site’s security certificate has expired';
    else if (code === 'UND_ERR_CONNECT_TIMEOUT') reason = 'the connection timed out';
    else if (code) reason = `the request failed (${code})`;
    return { ok: false, error: reason, url, host: hostOf(url), text: '', links: [], title: '' };
  }
}

const CAREER_RE = /career|jobs?|join[-_ ]?us|hiring|opportunit|internship|vacanc/i;
const SOCIAL_RE = /facebook|instagram|twitter|x\.com|linkedin|youtube|tiktok|threads|whatsapp|telegram|glassdoor|indeed|naukri/i;

export function careersLinks(page) {
  if (!page?.links) return [];
  const seen = new Set();
  const host = page.finalHost || page.host || '';
  return page.links
    .filter((l) => CAREER_RE.test(l.text) || CAREER_RE.test(l.url))
    .filter((l) => !SOCIAL_RE.test(l.url))
    .filter((l) => {
      if (seen.has(l.url)) return false;
      seen.add(l.url);
      return true;
    })
    .sort((a, b) => {
      const aSame = a.url.includes(host) ? 1 : 0;
      const bSame = b.url.includes(host) ? 1 : 0;
      return bSame - aSame;
    })
    .slice(0, 4);
}

export function mentionsCompany(text = '', company = '') {
  const words = String(company || '')
    .toLowerCase()
    .replace(/\b(pvt|private|ltd|limited|llp|inc|corp|corporation|technologies|technology|solutions|infotech|systems|labs|services|group|digital)\b/g, ' ')
    .split(/[^a-z0-9\u0C00-\u0C7F]+/i)
    .filter((w) => w.length > 2);
  if (!words.length) return null;
  const haystack = String(text || '').toLowerCase();
  const hits = words.filter((w) => haystack.includes(w));
  return { hits, words, ok: hits.length > 0 };
}

export function roleOnPage(pageText = '', role = '') {
  const tokens = String(role || '')
    .toLowerCase()
    .replace(/\bintern(ship)?\b/g, ' ')
    .split(/[^a-z0-9]+/i)
    .filter((w) => w.length > 2);
  if (!tokens.length) return null;
  const haystack = String(pageText || '').toLowerCase();
  const hits = tokens.filter((t) => haystack.includes(t));
  return { hits, tokens, ok: hits.length >= Math.max(1, Math.ceil(tokens.length * 0.6)) };
}
