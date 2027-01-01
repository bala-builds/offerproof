import { normalizeForCompare, shingles, jaccard, rootDomain } from './text.js';

function shared(a = [], b = []) {
  const setB = new Set(b.map((x) => String(x).toLowerCase()));
  return [...new Set(a.filter((x) => setB.has(String(x).toLowerCase())))];
}

function stripCompany(text = '', company = '') {
  let out = String(text);
  const words = String(company || '')
    .split(/[^A-Za-z\u0C00-\u0C7F]+/)
    .filter((w) => w.length > 2);
  for (const w of words) {
    out = out.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), ' companytoken ');
  }
  return out;
}

export function wordingSimilarity(textA, textB, companyA = '', companyB = '') {
  const wordsA = normalizeForCompare(stripCompany(textA, companyA)).split(' ').filter(Boolean).length;
  const wordsB = normalizeForCompare(stripCompany(textB, companyB)).split(' ').filter(Boolean).length;
  if (wordsA < 25 || wordsB < 25) return 0;
  const a = shingles(stripCompany(textA, companyA), 5);
  const b = shingles(stripCompany(textB, companyB), 5);
  if (!a.size || !b.size) return 0;
  let inter = 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  for (const x of small) if (large.has(x)) inter += 1;
  const overlap = inter / Math.min(a.size, b.size);
  const j = jaccard(a, b);
  return Math.max(j, overlap * 0.92);
}

export function findRelated(current, all = []) {
  const out = [];
  const cur = current.extracted || {};
  for (const other of all) {
    if (other.id === current.id) continue;
    const oth = other.extracted || {};
    const reasons = [];

    const upi = shared(cur.upiIds, oth.upiIds);
    if (upi.length) reasons.push({ type: 'upi', weight: 4, label: `Same UPI ID: ${upi[0]}` });

    const phone = shared(cur.phones, oth.phones);
    if (phone.length) reasons.push({ type: 'phone', weight: 3, label: `Same phone number: ${phone[0]}` });

    const email = shared(cur.emails, oth.emails);
    if (email.length) reasons.push({ type: 'email', weight: 4, label: `Same recruiter email: ${email[0]}` });

    let curSite = '';
    let othSite = '';
    try {
      curSite = cur.website ? rootDomain(new URL(cur.website).hostname) : '';
      othSite = oth.website ? rootDomain(new URL(oth.website).hostname) : '';
    } catch {
      /* ignore malformed urls */
    }
    if (curSite && othSite && curSite === othSite) {
      reasons.push({ type: 'website', weight: 3, label: `Same website: ${curSite}` });
    }

    const similarity = wordingSimilarity(current.text || '', other.text || '', cur.company, oth.company);
    if (similarity >= 0.5) {
      reasons.push({ type: 'template', weight: 3, label: `${Math.round(similarity * 100)}% of the wording matches` });
    }

    if (!reasons.length) continue;

    const differentCompany = Boolean(normCompany(cur.company) && normCompany(oth.company) && normCompany(cur.company) !== normCompany(oth.company));
    out.push({
      caseId: other.id,
      company: oth.company || 'Unnamed company',
      role: oth.role || '',
      level: other.level,
      createdAt: other.createdAt,
      isSample: Boolean(other.isSample),
      reasons,
      similarity: Math.round(similarity * 100),
      differentCompany,
      strength: reasons.reduce((s, r) => s + r.weight, 0),
    });
  }
  return out.sort((a, b) => b.strength - a.strength).slice(0, 6);
}

const LEGAL_WORDS = /\b(pvt|private|limited|ltd|llp|inc|incorporated|corp|corporation|co|company|technologies|technology|solutions|services|labs|laboratories|systems|infotech|software|group|india)\b/g;

export function normCompany(name = '') {
  return String(name)
    .toLowerCase()
    .replace(/\s*[|·]\s*(careers?|jobs?|job openings|hiring|home|official site|welcome).*$/, '')
    .replace(/\s*[-–—]\s*(careers?|jobs?|hiring).*$/, '')
    .replace(LEGAL_WORDS, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
