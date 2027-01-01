import { extractFields } from './extract.js';
import { buildFindings } from './rules.js';
import { scoreFindings } from './score.js';
import { aiRead } from './ai.js';
import { cleanOcrText, restoreCurrency } from './ocr-text.js';
import { findRelated } from './link.js';
import { fetchPage, careersLinks, mentionsCompany, roleOnPage } from './checks/website.js';
import { domainInfo } from './checks/domain.js';
import { validateCin, validateGstin } from './checks/identifiers.js';
import { hostOf, rootDomain } from './text.js';
import { newCaseId } from './store.js';

function levenshtein(a = '', b = '') {
  const m = a.length;
  const n = b.length;
  if (!m || !n) return Math.max(m, n);
  const prev = new Array(n + 1).fill(0).map((_, i) => i);
  for (let i = 1; i <= m; i += 1) {
    let last = prev[0];
    prev[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = tmp;
    }
  }
  return prev[n];
}

function companyTokens(name = '') {
  return String(name)
    .toLowerCase()
    .replace(/\b(pvt|private|ltd|limited|llp|inc|corp|corporation|technologies|technology|solutions|infotech|systems|labs|services|group|digital|india)\b/g, ' ')
    .split(/[^a-z0-9\u0C00-\u0C7F]+/)
    .filter((w) => w.length > 2);
}

function summarizeSite(page, domain) {
  if (!page) return null;
  return {
    url: page.url,
    finalUrl: page.finalUrl,
    host: page.host,
    finalHost: page.finalHost,
    ok: page.ok,
    status: page.status || null,
    title: page.title || '',
    redirected: Boolean(page.redirected),
    error: page.error || null,
    domain: domain
      ? {
          domain: domain.domain,
          ageDays: domain.ageDays,
          registeredAt: domain.registeredAt,
          registrar: domain.registrar,
          mx: domain.mx,
          rdapStatus: domain.rdapStatus,
        }
      : null,
  };
}

export async function runChecks({ extracted }) {
  const checks = {
    site: { provided: Boolean(extracted.website), url: extracted.website, page: null, domain: null },
    email: { info: null, matchesCompany: null, lookalike: false },
    company: { onSite: null },
    careers: { links: [], page: null, roleCheck: null, fromSubmitted: false },
    cin: null,
    gstin: null,
  };

  if (extracted.website) {
    const page = await fetchPage(extracted.website);
    checks.site.page = page;
    const host = page.finalHost || hostOf(extracted.website);
    checks.site.domain = await domainInfo(rootDomain(host));
    if (page.ok) {
      checks.company.onSite = mentionsCompany(page.text, extracted.company);
      const links = careersLinks(page);
      checks.careers.links = links;
      const submittedIsCareers = /career|jobs?|hiring|internship|vacanc/i.test(page.finalUrl || '');
      checks.careers.fromSubmitted = submittedIsCareers;
      let careersText = null;
      if (submittedIsCareers) {
        careersText = page.text;
        checks.careers.page = { url: page.finalUrl, ok: true, title: page.title, status: page.status, submitted: true };
      } else if (links.length) {
        const careersPage = await fetchPage(links[0].url);
        checks.careers.page = {
          url: careersPage.url,
          ok: careersPage.ok,
          title: careersPage.title,
          status: careersPage.status,
          submitted: false,
        };
        if (careersPage.ok) careersText = careersPage.text;
      }
      if (careersText && extracted.role) {
        checks.careers.roleCheck = roleOnPage(careersText, extracted.role);
      }
    }
  }

  if (extracted.recruiterEmail) {
    const domain = (extracted.recruiterEmail.split('@')[1] || '').toLowerCase();
    checks.email.info = await domainInfo(domain);
    const siteDomain = checks.site.domain?.domain ? rootDomain(checks.site.domain.domain) : '';
    const emailRoot = rootDomain(domain);
    if (siteDomain) {
      checks.email.matchesCompany = emailRoot === siteDomain;
      if (!checks.email.matchesCompany && emailRoot.length > 4 && siteDomain.length > 4) {
        checks.email.lookalike = levenshtein(emailRoot, siteDomain) <= 2;
      }
    } else {
      const tokens = companyTokens(extracted.company);
      if (tokens.length) checks.email.matchesCompany = tokens.some((t) => emailRoot.includes(t)) ? true : null;
    }
  }

  if (extracted.identifiers.cin.length) {
    checks.cin = { value: extracted.identifiers.cin[0], result: validateCin(extracted.identifiers.cin[0]) };
  }
  if (extracted.identifiers.gstin.length) {
    checks.gstin = { value: extracted.identifiers.gstin[0], result: validateGstin(extracted.identifiers.gstin[0]) };
  }

  return checks;
}

export function buildCase({ text, company = '', website = '', kind = 'text', id, createdAt, isSample = false, related = [] }) {
  const extracted = extractFields({ text, company, website });
  return { id, createdAt, isSample, kind, text, input: { company, website }, extracted, related };
}

export async function analyze({ text, company = '', website = '', kind = 'text', existingCases = [], isSample = false, id, createdAt }) {
  /* A screenshot carries the app's chrome around the message: clock, contact name,
     "TODAY", input placeholder. Strip it before anything is read, and put the currency
     back where OCR read the rupee sign as an asterisk. */
  const body = kind === 'screenshot' ? cleanOcrText(text) : restoreCurrency(text);
  const extracted = extractFields({ text: body, company, website });

  /* Optional reading pass. It can fill a field the rules left empty and it can comment,
     but it never touches the score: the findings and the 30 points stay with lib/rules.js. */
  let ai = { available: false, reason: 'off' };
  if (isSample) {
    ai = { available: false, reason: 'sample' };
  } else if (process.env.OFFERPROOF_AI !== '0') {
    try {
      ai = await aiRead(body);
    } catch {
      ai = { available: false, reason: 'error' };
    }
  }
  const filledByAi = [];
  if (ai.available) {
    const e = ai.extraction || {};
    if (!extracted.company && e.company) {
      extracted.company = e.company;
      extracted.companySource = 'ai';
      filledByAi.push('company');
    }
    if (!extracted.role && e.role) {
      extracted.role = e.role;
      filledByAi.push('role');
    }
    if (!extracted.stipend?.amount && e.stipend) {
      extracted.stipend = { ...(extracted.stipend || {}), label: e.stipend };
      filledByAi.push('stipend');
    }
    ai.filled = filledByAi;
  }
  const checks = await runChecks({ extracted });

  const draft = {
    id: id || newCaseId(),
    createdAt: createdAt || new Date().toISOString(),
    text: body,
    extracted,
    isSample,
  };
  const insufficient =
    !extracted.hasOfferStructure &&
    extracted.textLength < 90 &&
    !extracted.emails.length &&
    !extracted.phones.length &&
    !extracted.upiIds.length &&
    !extracted.website;

  const related = insufficient ? [] : findRelated(draft, existingCases);
  let findings = buildFindings({ text: body, extracted, checks, related });
  if (insufficient) findings = findings.filter((f) => f.state === 'could_not_check');

  const { score, level, counts } = scoreFindings(findings, related);
  const finalLevel = insufficient ? 'insufficient' : level;

  return {
    id: draft.id,
    createdAt: draft.createdAt,
    isSample,
    kind,
    text: body.slice(0, 20000),
    input: { company, website },
    extracted,
    checks: {
      site: summarizeSite(checks.site.page, checks.site.domain),
      email: {
        domain: extracted.recruiterEmail ? extracted.recruiterEmail.split('@')[1] : '',
        matchesCompany: checks.email.matchesCompany,
        lookalike: checks.email.lookalike,
        mx: checks.email.info?.mx ?? null,
        ageDays: checks.email.info?.ageDays ?? null,
      },
      careers: {
        links: checks.careers.links.map((l) => ({ url: l.url, text: l.text })).slice(0, 3),
        roleCheck: checks.careers.roleCheck,
        fromSubmitted: Boolean(checks.careers.fromSubmitted),
        page: checks.careers.page,
      },
      cin: checks.cin,
      gstin: checks.gstin,
    },
    findings,
    related,
    score,
    level: finalLevel,
    counts,
    languages: extracted.languages,
    ai: {
      available: ai.available,
      model: ai.model || '',
      reason: ai.reason || '',
      filled: ai.filled || [],
      notes: ai.notes || [],
    },
  };
}
