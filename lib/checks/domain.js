const cache = new Map();

/* DNS over HTTPS: the deployed build runs on Cloudflare Workers, where node:dns does not exist.
   Cloudflare's resolver first, Google's as a fallback. Same facts, same evidence lines. */
async function doh(name, type) {
  const urls = [
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
    `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { accept: 'application/dns-json' },
        signal: AbortSignal.timeout(6000),
        cache: 'no-store',
      });
      if (!res.ok) continue;
      const json = await res.json();
      if (json && typeof json.Status === 'number') return json;
    } catch {
      /* try the next resolver */
    }
  }
  return null;
}

function answersOf(json, typeCode) {
  const answers = Array.isArray(json?.Answer) ? json.Answer : [];
  return answers.filter((a) => a.type === typeCode);
}

function registrationDate(rdap) {
  const events = Array.isArray(rdap?.events) ? rdap.events : [];
  const reg = events.find((e) => /registration/i.test(e.eventAction || ''));
  return reg?.eventDate ? new Date(reg.eventDate) : null;
}

function registrarName(rdap) {
  const entities = Array.isArray(rdap?.entities) ? rdap.entities : [];
  for (const ent of entities) {
    if ((ent.roles || []).includes('registrar')) {
      const v = ent.vcardArray?.[1]?.find?.((row) => row[0] === 'fn');
      if (v?.[3]) return v[3];
    }
  }
  return '';
}

export async function domainInfo(rawDomain) {
  const domain = String(rawDomain || '').toLowerCase().replace(/^www\./, '').trim();
  if (!domain || !domain.includes('.')) return { domain, ok: false, error: 'not a domain' };
  if (cache.has(domain)) return cache.get(domain);

  const out = {
    domain,
    mx: null,
    a: null,
    registeredAt: null,
    ageDays: null,
    registrar: '',
    dnsError: null,
    rdapStatus: 'unknown',
  };

  const mxJson = await doh(domain, 'MX');
  if (!mxJson) {
    out.mx = null;
    out.dnsError = 'LOOKUP_FAILED';
  } else if (mxJson.Status === 3) {
    out.mx = false;
    out.dnsError = 'ENOTFOUND';
  } else {
    out.mx = answersOf(mxJson, 15).length > 0;
    if (!out.mx && mxJson.Status === 2) out.dnsError = 'SERVFAIL';
    if (!out.mx && !out.dnsError) out.dnsError = 'ENODATA';
  }

  const aJson = mxJson ? await doh(domain, 'A') : null;
  out.a = aJson ? answersOf(aJson, 1).length > 0 : null;

  try {
    const res = await fetch(`https://rdap.org/domain/${domain}`, {
      headers: {
        accept: 'application/rdap+json',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36',
      },
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (res.ok) {
      const json = await res.json();
      const reg = registrationDate(json);
      if (reg && !Number.isNaN(reg.getTime())) {
        out.registeredAt = reg.toISOString();
        out.ageDays = Math.max(0, Math.round((Date.now() - reg.getTime()) / 86400000));
      }
      out.registrar = registrarName(json);
      out.rdapStatus = out.registeredAt ? 'ok' : 'no-registration-event';
    } else {
      out.rdapStatus = `http-${res.status}`;
    }
  } catch (err) {
    out.rdapStatus = err?.name === 'TimeoutError' ? 'timeout' : 'error';
  }

  cache.set(domain, out);
  return out;
}
