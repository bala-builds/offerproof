import { detectLanguages, hostOf, normalizeUrl, domainTokens, titleCase, quoteContext } from './text.js';
import {
  COMPANY_SUFFIXES, EMAIL_DOMAINS, FREE_MAIL_DOMAINS, UPI_HANDLES, FEE_TERMS, FEE_NEGATIONS,
  CONDITION_TERMS, URGENCY_TERMS, THREAT_TERMS, SCARCITY_TERMS, SENSITIVE_CATEGORIES, ROLE_WORDS, NEGATION_WORDS,
} from './lexicon.js';

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z]{2,})+/g;
const AT_RE = /[A-Za-z0-9][A-Za-z0-9._-]*@[A-Za-z][A-Za-z0-9]{1,}/g;
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"')\]]+/gi;
const PHONE_RE = /(?:\+?91[\s.-]?)?[6-9]\d{4}[\s.-]?\d{5}\b/g;
const AMOUNT_RE = /(?:₹|rs\.?|inr|rupees?|రూ\.?)\s*([\d,]+(?:\.\d{1,2})?)/gi;
const AMOUNT_RE2 = /\b([\d,]+(?:\.\d{1,2})?)\s*(?:rupees?|రూపాయలు|\/-)/gi;
const CIN_RE = /\b([LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6})\b/g;
const GSTIN_RE = /\b(\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d])\b/g;

const STOP_FIRST = new Set([
  'dear', 'congratulations', 'congrats', 'offer', 'internship', 'letter', 'subject', 'from', 'to',
  'role', 'position', 'stipend', 'duration', 'regards', 'thanks', 'thank', 'selected', 'we', 'our',
  'your', 'this', 'you', 'the', 'if', 'please', 'contact', 'website', 'email', 'phone', 'address',
  'join', 'hiring', 'team', 'hr', 'manager', 'executive', 'candidate', 'note', 'important', 'last',
  'date', 'deadline', 'interview', 'test', 'round', 'project', 'work', 'location', 'company',
  'organization', 'organisation', 'warm', 'greetings', 'hello', 'hi', 'sir', 'madam', 'best',
  'kind', 'sincerely', 'selected for', 'and', 'or', 'for', 'at', 'with', 'by', 're', 'fwd',
  'is', 'are', 'was', 'were', 'has', 'have', 'will', 'can', 'may', 'picked', 'selected', 'chosen',
]);

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function termToRegex(term) {
  const latin = /^[\x00-\x7F]+$/.test(term);
  const body = term.split(/\s+/).map(escapeRe).join('\\s+');
  return new RegExp(latin ? `(?<![A-Za-z])${body}(?![A-Za-z])` : body, 'gi');
}

export function findTerms(text, terms) {
  const hits = [];
  for (const term of terms) {
    const re = termToRegex(term);
    let m;
    while ((m = re.exec(text)) !== null) {
      hits.push({ term, index: m.index, match: m[0], length: m[0].length });
      if (re.lastIndex === m.index) re.lastIndex += 1;
    }
  }
  const kept = hits.filter(
    (h) => !hits.some((o) => o !== h && o.index <= h.index && o.index + o.length >= h.index + h.length && o.length > h.length),
  );
  return kept.sort((a, b) => a.index - b.index);
}

function uniq(list) {
  return [...new Set(list.filter(Boolean))];
}

function classifyContacts(text) {
  const emails = [];
  const upiIds = [];
  for (const m of text.matchAll(EMAIL_RE)) {
    const addr = m[0];
    const domain = addr.split('@')[1]?.toLowerCase() || '';
    if (UPI_HANDLES.includes(domain) && !EMAIL_DOMAINS.includes(domain)) upiIds.push(addr);
    else emails.push(addr);
  }
  for (const m of text.matchAll(AT_RE)) {
    const token = m[0];
    if (emails.some((e) => e.toLowerCase() === token.toLowerCase())) continue;
    if (upiIds.some((u) => u.toLowerCase() === token.toLowerCase())) continue;
    const domain = (token.split('@')[1] || '').toLowerCase();
    if (UPI_HANDLES.includes(domain)) upiIds.push(token);
  }
  return { emails: uniq(emails), upiIds: uniq(upiIds) };
}

/* End a company name at the first real sentence boundary, but let abbreviations through:
   "Acme Pvt. Ltd. is hiring" keeps "Acme Pvt. Ltd", "Sahasra Labs. You are picked" keeps
   "Sahasra Labs". */
const ABBREV = /^(pvt|ltd|limited|inc|co|no|llp|corp|dr|mr|ms|mrs)$/i;
function sentenceCut(name = '') {
  const parts = name.split(/(?<=\.)\s+/);
  if (parts.length === 1) return name;
  let acc = parts[0];
  let i = 1;
  while (i < parts.length) {
    const lastWord = acc.replace(/\.$/, '').split(/\s+/).pop();
    if (!ABBREV.test(lastWord)) break;
    acc = `${acc} ${parts[i]}`;
    i += 1;
  }
  return acc;
}

function cleanCompanyName(name = '') {
  let words = name.replace(/[",;:]+$/g, '').trim().split(/\s+/);
  while (words.length && STOP_FIRST.has(words[0].toLowerCase().replace(/[.,:]/g, ''))) words = words.slice(1);
  while (words.length && STOP_FIRST.has(words[words.length - 1].toLowerCase().replace(/[.,:]/g, ''))) words = words.slice(0, -1);
  const out = words
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*[|·]\s*(careers?|jobs?|job openings|hiring|home|official site|welcome).*$/i, '')
    .replace(/\s*[-–—]\s*(careers?|jobs?|job openings|hiring).*$/i, '')
    .replace(/\.+$/, '')
    .trim();
  if (out.length < 2 || out.length > 90) return '';
  if (!/[A-Z]/.test(out)) return '';
  return out;
}

function companyCandidates(text) {
  const found = [];
  const flat = text.replace(/\n(?=[A-Za-z])/g, ' ');
  const suffixGroup = COMPANY_SUFFIXES.map((s) => escapeRe(s).replace(/\\ /g, '\\s+').replace(/\\\./g, '\\.?')).join('|');
  const re = new RegExp(
    `([A-Z][A-Za-z&.'’-]*(?:\\s+[A-Z][A-Za-z&.'’-]*){0,4})\\s+(?:${suffixGroup})\\b`,
    'g',
  );
  let m;
  while ((m = re.exec(flat)) !== null) {
    /* Take the segment from the match to the next bracket, angle bracket or line end.
       Working forward from the match keeps later matches valid even after a header line
       was cut short at an email address. */
    const window = flat.slice(m.index, m.index + 140);
    let seg = window.split(/[<(]/)[0];
    const before = flat.slice(Math.max(0, m.index - 90), m.index);
    const leftTokens = before.split(/[<(]/).pop().trim().split(/\s+/);
    const taken = [];
    for (let i = leftTokens.length - 1; i >= 0 && taken.length < 7; i--) {
      const w = leftTokens[i].replace(/^[^A-Za-z&]+|[^A-Za-z&.]+$/g, '');
      if (/^[A-Z][A-Za-z&.'’-]*$/.test(w) || /^(of|and|&|the|for)$/i.test(w)) taken.unshift(leftTokens[i]);
      else break;
    }
    let name = sentenceCut([...taken, seg].join(' '));
    name = name
      .split(/\s+(?=stipend|salary|ctc|location|duration|joining|deadline|regards|dear|subject)\b/i)[0]
      .split(/\s+(?=pay|send|apply|submit|visit|contact|call|email|reply|confirm|within|rs\b|inr\b|₹|to\s+confirm)\b/i)[0]
      .split(',')[0]
      .split(',')[0];
    const clean = cleanCompanyName(name);
    if (clean) found.push({ name: clean, index: m.index, strong: /pvt|ltd|limited|llp|inc|corp/i.test(m[0]) });
  }
  const labelled = text.match(/(?:company|organisation|organization)\s*(?:name)?\s*[:\-]\s*([A-Za-z][A-Za-z&.'’\- ]{2,50})/i);
  if (labelled) {
    const name = cleanCompanyName(labelled[1]);
    if (name) found.push({ name, index: labelled.index, strong: true });
  }
  const signature = text.match(/(?:regards|thanks|sincerely|best wishes)[,\s]*\n(?:[^\n]*\n){0,3}?([A-Z][A-Za-z&.'’\- ]{2,50})\s*$/m);
  if (signature) {
    const name = cleanCompanyName(signature[1]);
    if (name) found.push({ name, index: signature.index, strong: false });
  }
  return found;
}

function pickCompany(text, provided, website, emails) {
  if (provided && provided.trim()) return { name: provided.trim(), source: 'provided' };
  const all = companyCandidates(text);
  /* A header line can yield "Sri Venkateswara Institute" while the body yields the full
     "Sri Venkateswara Institute of Technology". The shorter name is the same entity, so
     drop any candidate that is a strict prefix of another. */
  const candidates = all.filter(
    (c) => !all.some((o) => o !== c && o.name.toLowerCase().startsWith(`${c.name.toLowerCase()} `)),
  );
  if (candidates.length) {
    const scored = candidates.map((c) => {
      let score = c.strong ? 4 : 1;
      score += Math.min(3, text.split(c.name).length - 1);
      if (c.index > text.length * 0.6) score += 1;
      return { ...c, score };
    });
    scored.sort((a, b) => b.score - a.score || a.index - b.index);
    return { name: scored[0].name, source: 'text' };
  }
  const siteHost = hostOf(website);
  const emailDomain = emails[0] ? emails[0].split('@')[1] : '';
  const host = siteHost || (FREE_MAIL_DOMAINS.includes(emailDomain.toLowerCase()) ? '' : emailDomain);
  const tokens = domainTokens(host);
  if (tokens.length) return { name: titleCase(tokens.join(' ')), source: 'domain' };
  return { name: '', source: 'none' };
}

function extractRole(text) {
  const BAD_FIRST = new Set([
    'your', 'our', 'my', 'this', 'that', 'the', 'a', 'an', 'its', 'their', 'his', 'her', 'we', 'you',
    'i', 'if', 'when', 'after', 'before', 'and', 'or', 'for', 'with', 'from', 'will', 'can', 'may',
    'please', 'dear', 'candidate', 'subject', 're', 'fwd', 'internship', 'offer', 'letter', 'is',
    'are', 'was', 'were', 'be', 'have', 'has', 'had', 'not', 'no', 'all', 'any', 'each', 'every',
  ]);
  const patterns = [
    { re: /\b([A-Z][A-Za-z/&.+-]*(?:\s+[A-Za-z/&.+-]+){0,3})\s+intern(?:ship)?\b/gi, suffix: ' Intern', weight: 1 },
    { re: /(?:role|position|profile|post|designation)\s*(?:of|:|-|–)\s*([A-Za-z][A-Za-z/&.+\- ]{2,40})/gi, suffix: '', weight: 2 },
    { re: /intern(?:ship)?\s+(?:in|for)\s+([A-Za-z][A-Za-z/&.+\- ]{3,40})/gi, suffix: ' Intern', weight: 1 },
  ];
  const candidates = [];
  for (const { re, suffix, weight } of patterns) {
    for (const m of text.matchAll(re)) {
      let role = `${m[1]}${suffix}`
        .replace(/\s+/g, ' ')
        .replace(/[.,;:]+$/, '')
        .replace(/\s+(at|with|for|and|the|position|role|in|is)\s*$/i, '')
        .trim();
      role = role.replace(/^(picked|selected|chosen|hired|applied|shortlisted|considered)\s+(for|as|to)\s+(the|a|an)?\s*/i, '');
      const words = role.split(' ');
      while (words.length && BAD_FIRST.has(words[0].toLowerCase().replace(/[^a-z]/g, ''))) words.shift();
      role = words.join(' ').replace(/^[-–\s]+/, '').trim();
      if (role.length < 4 || role.length > 48) continue;
      const first = role.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '');
      if (BAD_FIRST.has(first)) continue;
      if (!/[A-Za-z]{3}/.test(role)) continue;
      const hasRoleWord = ROLE_WORDS.some((w) => new RegExp(`\\b${escapeRe(w)}\\b`, 'i').test(role));
      candidates.push({ role, score: weight + (hasRoleWord ? 2 : 0) + (/intern/i.test(role) ? 1 : 0), index: m.index });
    }
  }
  if (candidates.length) {
    candidates.sort((a, b) => b.score - a.score || a.index - b.index);
    return candidates[0].role;
  }
  const plain = text.replace(EMAIL_RE, ' ').replace(URL_RE, ' ').replace(AT_RE, ' ');
  const word = ROLE_WORDS.find((w) => {
    const near = new RegExp(`\\b${escapeRe(w)}\\b[^.!?]{0,24}\\bintern`, 'i');
    const near2 = new RegExp(`intern[^.!?]{0,24}\\b${escapeRe(w)}\\b`, 'i');
    return near.test(plain) || near2.test(plain);
  });
  if (word) return `${titleCase(word)} Intern`;
  return '';
}

function extractAmounts(text) {
  const amounts = [];
  for (const m of text.matchAll(AMOUNT_RE)) {
    const value = Number(m[1].replace(/,/g, ''));
    if (Number.isFinite(value) && value > 0) amounts.push({ value, raw: m[0].trim(), index: m.index });
  }
  for (const m of text.matchAll(AMOUNT_RE2)) {
    const value = Number(m[1].replace(/,/g, ''));
    if (Number.isFinite(value) && value > 0) amounts.push({ value, raw: m[0].trim(), index: m.index });
  }
  return amounts;
}

function extractStipend(text, amounts) {
  const m = text.match(/(?:stipend|salary|compensation|pay)\s*(?:of|:|-|is)?\s*(?:₹|rs\.?|inr)?\s*([\d,]{3,9})/i);
  if (m) {
    const value = Number(m[1].replace(/,/g, ''));
    const perMonth = /per\s+month|\/\s*month|monthly|pm\b/i.test(text.slice(m.index, m.index + 80));
    return { amount: value, label: `₹${value.toLocaleString('en-IN')}${perMonth ? ' per month' : ''}` };
  }
  const near = amounts.find((a) => /per\s+month|monthly|\/\s*month/i.test(text.slice(a.index, a.index + 40)));
  if (near) return { amount: near.value, label: `${near.raw} per month` };
  return { amount: null, label: '' };
}

function extractDeadline(text) {
  const m = text.match(/within\s+(\d{1,3}|two|three|five|ten|fifteen|twenty|thirty)\s*(minutes?|mins?|hours?|hrs?|days?)/i);
  if (m) {
    const words = { two: 2, three: 3, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30 };
    const n = words[m[1].toLowerCase()] || Number(m[1]);
    const unit = m[2].toLowerCase();
    const minutes = /^min/.test(unit) ? n : /^h/.test(unit) ? n * 60 : n * 1440;
    return { text: m[0], minutes };
  }
  const telugu = text.match(/(\d{1,3})\s*(నిమిషాల్లో|నిమిషాల|గంటల్లో|గంటల)/);
  if (telugu) {
    const n = Number(telugu[1]);
    const minutes = /నిమిష/.test(telugu[2]) ? n : n * 60;
    return { text: telugu[0], minutes };
  }
  const date = text.match(/(?:by|before|last date[:\s]*)\s*(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*\d{0,4})/i);
  if (date) return { text: date[0], minutes: null };
  return { text: '', minutes: null };
}

export function extractFields({ text = '', company = '', website = '' } = {}) {
  const body = String(text || '');
  const { emails, upiIds } = classifyContacts(body);
  const phones = uniq((body.match(PHONE_RE) || []).map((p) => p.replace(/[\s.-]/g, '')));
  const urls = uniq((body.match(URL_RE) || []).map((u) => normalizeUrl(u)));
  const primaryWebsite = normalizeUrl(website) || urls[0] || '';
  const companyPick = pickCompany(body, company, primaryWebsite, emails);

  const amounts = extractAmounts(body);
  const feeHits = findTerms(body, FEE_TERMS);
  const negHits = findTerms(body, FEE_NEGATIONS);
  /* A negation only counts when it is a word of its own, in the few words right before
     the fee term. Substring matching here once read "Nexora" and "Technologies" as "no". */
  const negationNear = feeHits.filter((h) => {
    const before = body.slice(Math.max(0, h.index - 48), h.index).toLowerCase();
    const clause = before.split(/[.;:!?\n]/).pop() || '';
    const tail = clause.trim().split(/\s+/).slice(-6).join(' ');
    return NEGATION_WORDS.some((w) => {
      if (w === 'without') return false; // "without the fee" is a demand, not a negation; the phrase list covers "without any fee"
      const word = escapeRe(w);
      return new RegExp(`(^|[^a-z\u0C00-\u0C7F])${word}([^a-z\u0C00-\u0C7F]|$)`, 'i').test(tail);
    });
  });
  const conditional = findTerms(body, CONDITION_TERMS);
  const urgency = findTerms(body, URGENCY_TERMS);
  const scarcity = findTerms(body, SCARCITY_TERMS);
  const threats = findTerms(body, THREAT_TERMS);
  const refundable = /refundable|refund(?:ed)?\s+after|money\s*back/i.test(body);
  const mentionsFee = feeHits.length > 0;
  const feeNegated = negHits.length > 0 || (mentionsFee && negationNear.length === feeHits.length);

  const sensitive = [];
  for (const cat of SENSITIVE_CATEGORIES) {
    const hits = findTerms(body, cat.terms);
    if (hits.length) {
      sensitive.push({
        id: cat.id,
        label: cat.label,
        weight: cat.weight,
        term: hits[0].match,
        context: quoteContext(body, hits[0].index, hits[0].length),
      });
    }
  }

  const cin = uniq(body.match(CIN_RE) || []);
  const gstin = uniq(body.match(GSTIN_RE) || []);
  const stipend = extractStipend(body, amounts);
  const deadline = extractDeadline(body);
  const languages = detectLanguages(body);
  const recruiterEmail = emails.find((e) => /hr|recruit|talent|career|hiring|people/i.test(e)) || emails[0] || '';

  return {
    company: companyPick.name,
    companySource: companyPick.source,
    recruiterEmail,
    emails,
    upiIds,
    phones,
    urls,
    website: primaryWebsite,
    role: extractRole(body),
    stipend,
    deadline,
    payment: {
      mentionsFee,
      feeNegated,
      conditional: conditional.map((c) => c.match),
      refundable,
      amounts: amounts.map((a) => ({ value: a.value, raw: a.raw })),
      upiIds,
      feeTerms: uniq(feeHits.map((h) => h.match)),
      feeEvidence: feeHits[0] ? quoteContext(body, feeHits[0].index, feeHits[0].length) : '',
      negationEvidence: negHits[0] ? quoteContext(body, negHits[0].index, negHits[0].length) : '',
    },
    sensitive,
    urgency: urgency.map((u) => ({ term: u.match, context: quoteContext(body, u.index, u.length) })),
    scarcity: scarcity.map((u) => ({ term: u.match, context: quoteContext(body, u.index, u.length) })),
    threats: threats.map((t) => ({ term: t.match, context: quoteContext(body, t.index, t.length) })),
    identifiers: { cin, gstin },
    languages,
    textLength: body.trim().length,
    hasOfferStructure: /(offer letter|internship|intern\b|selected|stipend|role|position|joining)/i.test(body),
    freeMail: emails.some((e) => FREE_MAIL_DOMAINS.includes((e.split('@')[1] || '').toLowerCase())),
  };
}
