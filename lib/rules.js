import { quoteContext } from './text.js';
import { FREE_MAIL_DOMAINS } from './lexicon.js';

const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

export function buildFindings({ text, extracted, checks = {}, related = [] }) {
  const out = [];
  const add = (f) => out.push({ weight: 0, evidence: '', source: 'message', ...f });
  const company = extracted.company || 'the company';

  /* ---------- Company identity ---------- */
  add({
    id: 'company_registry',
    group: 'Company',
    state: 'could_not_check',
    label: 'Company registration',
    detail:
      'No free company-registry (MCA) lookup is available to this build, so the registration is not confirmed either way. If the offer shows a CIN or GSTIN, check the number on mca.gov.in or gst.gov.in before you pay anything.',
    source: 'registry',
  });

  if (checks.cin?.value) {
    if (checks.cin.result?.valid) {
      add({
        id: 'cin_format',
        group: 'Company',
        state: 'could_not_check',
        label: 'CIN format is valid',
        detail: `The CIN ${checks.cin.value} is shaped like a real company number (state ${checks.cin.result.state}, incorporated ${checks.cin.result.year}). That does not confirm the company exists or that this offer comes from it. Search the CIN on mca.gov.in.`,
        evidence: checks.cin.value,
        source: 'identifier',
      });
    } else {
      add({
        id: 'cin_invalid',
        group: 'Company',
        state: 'warning',
        weight: 3,
        label: 'CIN is not a valid company number',
        detail: `The CIN ${checks.cin.value} fails the official format check (${(checks.cin.result?.issues || [checks.cin.result?.reason]).filter(Boolean).join('; ')}). A company quoting its own registration number usually gets this right.`,
        evidence: checks.cin.value,
        source: 'identifier',
      });
    }
  }

  if (checks.gstin?.value) {
    if (checks.gstin.result?.valid) {
      add({
        id: 'gstin_format',
        group: 'Company',
        state: 'could_not_check',
        label: 'GSTIN checksum is valid',
        detail: `The GSTIN ${checks.gstin.value} passes the checksum test. That confirms the number is well formed, not that it belongs to this company. Verify it on gst.gov.in.`,
        evidence: checks.gstin.value,
        source: 'identifier',
      });
    } else {
      add({
        id: 'gstin_invalid',
        group: 'Company',
        state: 'warning',
        weight: 3,
        label: 'GSTIN fails its checksum',
        detail: `The GSTIN ${checks.gstin.value} does not pass the official checksum (${checks.gstin.result?.reason || 'invalid'}). Either it was mistyped or it was invented.`,
        evidence: checks.gstin.value,
        source: 'identifier',
      });
    }
  }

  /* ---------- Website ---------- */
  if (checks.site?.provided) {
    const page = checks.site.page || {};
    if (page.ok) {
      add({
        id: 'website_loads',
        group: 'Website',
        state: 'verified',
        label: 'Website responds',
        detail: `The submitted website loaded (HTTP ${page.status}) at ${page.finalUrl}.`,
        evidence: page.title || page.finalUrl,
        source: 'website',
      });
    } else {
      add({
        id: 'website_down',
        group: 'Website',
        state: 'warning',
        weight: 2,
        label: 'Submitted website did not load',
        detail: `${page.url || checks.site.url} could not be opened: ${page.error || 'no response'}. A hiring site that does not resolve is a warning sign, though a real company can also have a broken site.`,
        source: 'website',
      });
    }

    if (page.redirected) {
      add({
        id: 'website_redirect',
        group: 'Website',
        state: 'warning',
        weight: 2,
        label: 'Website redirects to a different domain',
        detail: `${page.host} sent the browser to ${page.finalHost}. Check which of the two is the company’s real domain.`,
        evidence: `${page.host} → ${page.finalHost}`,
        source: 'website',
      });
    }

    const onSite = checks.company?.onSite;
    if (onSite && extracted.company) {
      if (onSite.ok) {
        add({
          id: 'company_on_site',
          group: 'Website',
          state: 'verified',
          label: 'Website mentions the company name',
          detail: `The page text mentions “${onSite.hits[0]}”, matching the name in the offer.`,
          evidence: page.title,
          source: 'website',
        });
      } else {
        add({
          id: 'company_not_on_site',
          group: 'Website',
          state: 'warning',
          weight: 2,
          label: 'Website does not mention the company name',
          detail: `The page at ${page.finalUrl} never mentions ${extracted.company}. The site may be a template reused under different company names.`,
          evidence: page.title,
          source: 'website',
        });
      }
    }

    const dom = checks.site.domain;
    if (dom?.ageDays != null) {
      if (dom.ageDays < 90) {
        add({
          id: 'domain_new',
          group: 'Website',
          state: 'warning',
          weight: 3,
          label: `Domain registered ${dom.ageDays} days ago`,
          detail: `The domain ${dom.domain} was registered on ${new Date(dom.registeredAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}. Companies that run internships have usually held their domain for years; a brand-new domain is a common sign of a throwaway hiring site.`,
          evidence: `${dom.domain} registered ${dom.registeredAt?.slice(0, 10)}`,
          source: 'domain registry',
        });
      } else if (dom.ageDays < 365) {
        add({
          id: 'domain_young',
          group: 'Website',
          state: 'warning',
          weight: 1,
          label: `Domain is ${Math.round(dom.ageDays / 30)} months old`,
          detail: `The domain ${dom.domain} was registered on ${new Date(dom.registeredAt).toLocaleDateString('en-IN')}. Young domains are worth a second look, though new companies do exist.`,
          evidence: `${dom.domain} registered ${dom.registeredAt?.slice(0, 10)}`,
          source: 'domain registry',
        });
      } else {
        add({
          id: 'domain_aged',
          group: 'Website',
          state: 'verified',
          label: `Domain registered ${Math.floor(dom.ageDays / 365)} years ago`,
          detail: `The domain ${dom.domain} has been registered since ${new Date(dom.registeredAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}.`,
          evidence: `${dom.domain} registered ${dom.registeredAt?.slice(0, 10)}`,
          source: 'domain registry',
        });
      }
    } else {
      add({
        id: 'domain_age_unknown',
        group: 'Website',
        state: 'could_not_check',
        label: 'Domain age',
        detail: `The domain registry did not return registration data for ${checks.site.domain?.domain || 'this site'}, so its age is unknown.`,
        source: 'domain registry',
      });
    }

    if (checks.careers?.fromSubmitted) {
      add({
        id: 'careers_page',
        group: 'Website',
        state: 'verified',
        label: 'Submitted page is the careers page',
        detail: `The link given is already the company’s careers page (${page.finalUrl}).`,
        evidence: page.finalUrl,
        source: 'website',
      });
    } else if (checks.careers?.links?.length) {
      add({
        id: 'careers_page',
        group: 'Website',
        state: 'verified',
        label: 'Careers page found',
        detail: `A careers link was found on the site: ${checks.careers.links[0].url}`,
        evidence: checks.careers.links[0].url,
        source: 'website',
      });
    }

    if (checks.careers?.links?.length || checks.careers?.fromSubmitted) {
      if (checks.careers.roleCheck) {
        if (checks.careers.roleCheck.ok) {
          add({
            id: 'role_listed',
            group: 'Website',
            state: 'verified',
            label: 'This role appears on the careers page',
            detail: `The careers page mentions ${checks.careers.roleCheck.hits.join(', ')}, matching the role in the offer.`,
            source: 'website',
          });
        } else {
          add({
            id: 'role_not_listed',
            group: 'Website',
            state: 'could_not_check',
            weight: 0,
            label: 'This role is not on the careers page',
            detail: `The careers page does not mention ${extracted.role || 'this role'}. Many companies hire interns through campus drives without posting each role, so this is a gap to confirm rather than a warning sign.`,
            source: 'website',
          });
        }
      }
    } else if (page.ok) {
      add({
        id: 'no_careers_page',
        group: 'Website',
        state: 'could_not_check',
        label: 'No careers page found',
        detail: 'No careers or jobs link was found on the site, so the role could not be checked against a jobs page.',
        source: 'website',
      });
    }
  } else {
    add({
      id: 'no_website',
      group: 'Website',
      state: 'could_not_check',
      label: 'Company website',
      detail: 'No website was submitted and none appeared in the message, so the site could not be compared with the company.',
      source: 'message',
    });
  }

  /* ---------- Recruiter ---------- */
  const email = extracted.recruiterEmail;
  if (email) {
    const domain = (email.split('@')[1] || '').toLowerCase();
    const isFree = FREE_MAIL_DOMAINS.includes(domain);
    if (isFree) {
      add({
        id: 'free_mail',
        group: 'Recruiter',
        state: 'warning',
        weight: 3,
        label: 'Recruiter writes from a free email service',
        detail: `${email} is a personal mailbox on ${domain}. Anyone can create a Gmail address in a company’s name; a real HR team writes from the company’s own domain.`,
        evidence: email,
        source: 'email',
      });
    } else if (checks.email?.matchesCompany === true) {
      add({
        id: 'email_on_company_domain',
        group: 'Recruiter',
        state: 'verified',
        label: 'Recruiter email is on the company’s domain',
        detail: `${email} uses ${domain}, the same domain as the company website.`,
        evidence: email,
        source: 'email',
      });
    } else if (checks.email?.matchesCompany === false) {
      add({
        id: 'email_other_domain',
        group: 'Recruiter',
        state: 'warning',
        weight: 3,
        label: 'Recruiter email is on a different domain',
        detail: `${email} is on ${domain}, but the company’s site is ${checks.site?.domain?.domain || 'on another domain'}. Confirm the address with the company before replying.`,
        evidence: email,
        source: 'email',
      });
    }

    if (checks.email?.lookalike) {
      add({
        id: 'email_lookalike',
        group: 'Recruiter',
        state: 'warning',
        weight: 4,
        label: 'Recruiter domain looks like a misspelling',
        detail: `${domain} is one or two characters away from the company’s real domain. Misspelled domains are used to impersonate a company’s mail.`,
        evidence: email,
        source: 'email',
      });
    }

    const info = checks.email?.info;
    if (info?.mx === true && !isFree) {
      add({
        id: 'email_mx_ok',
        group: 'Recruiter',
        state: 'verified',
        label: 'Email domain can receive mail',
        detail: `${domain} has working mail servers, so the address is at least deliverable.`,
        evidence: `${domain} MX records found`,
        source: 'DNS',
      });
    } else if (info?.mx === false) {
      add({
        id: 'email_mx_missing',
        group: 'Recruiter',
        state: 'warning',
        weight: 3,
        label: 'Email domain cannot receive mail',
        detail: `${domain} has no mail server records (${info.dnsError || 'no MX'}). Mail sent to ${email} will bounce, so replies never reach anyone.`,
        evidence: `${domain} has no MX records`,
        source: 'DNS',
      });
    } else if (info && info.mx == null) {
      add({
        id: 'email_mx_unknown',
        group: 'Recruiter',
        state: 'could_not_check',
        label: 'Email domain mail records',
        detail: `The DNS lookup for ${domain} did not complete, so it is unknown whether the address can receive mail.`,
        source: 'DNS',
      });
    }
  } else {
    add({
      id: 'no_recruiter_email',
      group: 'Recruiter',
      state: 'could_not_check',
      label: 'Recruiter email',
      detail: 'No recruiter email was in the submission. Ask for it and run the check again: a real recruiter replies from the company’s domain.',
      source: 'message',
    });
  }

  /* ---------- Payment ---------- */
  const pay = extracted.payment;
  if (pay.mentionsFee && !pay.feeNegated) {
    const evidence = pay.feeEvidence;
    if (pay.conditional.length) {
      add({
        id: 'fee_conditional',
        group: 'Payment',
        state: 'warning',
        weight: 3,
        label: 'Payment is a condition of selection',
        detail: `The message ties money to keeping the seat (“${pay.conditional[0]}”). Legitimate employers do not make an offer depend on a payment.`,
        evidence,
        source: 'message',
      });
    } else {
      add({
        id: 'fee_requested',
        group: 'Payment',
        state: 'warning',
        weight: 2,
        label: 'Money is requested from the candidate',
        detail: 'The message asks the candidate for a fee or deposit. Internships do not normally charge the intern.',
        evidence,
        source: 'message',
      });
    }

    if (pay.refundable) {
      add({
        id: 'fee_refundable',
        group: 'Payment',
        state: 'warning',
        weight: 2,
        label: 'The fee is described as refundable',
        detail: '“Refundable” is the most common way a fake offer makes a payment sound safe. Money sent before joining is usually gone; there is no enforceable refund.',
        evidence,
        source: 'message',
      });
    }

    if (extracted.upiIds.length) {
      add({
        id: 'personal_upi',
        group: 'Payment',
        state: 'warning',
        weight: 3,
        label: 'Payment goes to a UPI ID, not a company account',
        detail: `The money is asked for on the UPI handle ${extracted.upiIds[0]}. A UPI handle belongs to a person, and it is the hardest payment to reverse. Companies collect fees, if at all, into a current account in the company’s name.`,
        evidence: extracted.upiIds[0],
        source: 'message',
      });
    }
  } else if (pay.mentionsFee && pay.feeNegated) {
    add({
      id: 'no_fee_stated',
      group: 'Payment',
      state: 'verified',
      label: 'The message says no fee is charged',
      detail: 'It states that no fee is taken at this stage, which is what a real employer says. Keep it in mind if a later message asks for money.',
      evidence: pay.negationEvidence,
      source: 'message',
    });
  } else if ((extracted.upiIds || []).length) {
    add({
      id: 'no_payment_request',
      group: 'Payment',
      state: 'could_not_check',
      label: 'Payment wording not recognised',
      detail: `The message shows a payment handle (${extracted.upiIds.join(', ')}) but the wording around it did not match the fee terms this build knows. Read the message again before you send anything: a payment handle in a job offer is worth a second look.`,
      source: 'message',
    });
  } else {
    add({
      id: 'no_payment_request',
      group: 'Payment',
      state: 'verified',
      label: 'No payment was requested',
      detail: 'Nothing in this submission asks the candidate for money, a deposit or a fee.',
      source: 'message',
    });
  }

  /* ---------- Pressure ---------- */
  if (extracted.urgency.length) {
    const minutes = extracted.deadline?.minutes;
    const short = minutes != null && minutes <= 180;
    add({
      id: 'urgency',
      group: 'Pressure',
      state: 'warning',
      weight: short ? 3 : 2,
      label: short
        ? `A deadline of ${minutes < 90 ? `${minutes} minutes` : `${Math.round(minutes / 60)} hours`}`
        : 'Urgency is used to push a decision',
      detail: short
        ? 'The message gives the student minutes to decide and pay. Real recruiters give days, and a genuine offer does not expire while you think.'
        : 'The message pushes for a fast decision (“' + extracted.urgency[0].term + '”). Pressure to act before checking is a standard tactic in fee scams.',
      evidence: extracted.urgency[0].context,
      source: 'message',
    });
  } else {
    add({
      id: 'no_urgency',
      group: 'Pressure',
      state: 'verified',
      label: 'No time pressure in the message',
      detail: 'Nothing here sets a short deadline or pushes for an immediate reply.',
      source: 'message',
    });
  }

  if ((extracted.scarcity || []).length) {
    add({
      id: 'scarcity',
      group: 'Pressure',
      state: 'warning',
      weight: 2,
      label: 'Scarcity is used to hurry the decision',
      detail: `The message says seats or time are running out (“${extracted.scarcity[0].term}”). A real intake does not need to scare you into a decision.`,
      evidence: extracted.scarcity[0].context,
      source: 'message',
    });
  }

  if (extracted.threats.length) {
    add({
      id: 'threat',
      group: 'Pressure',
      state: 'warning',
      weight: 2,
      label: 'Loss of the seat is used as a threat',
      detail: 'The message warns that the seat or offer will be taken away. That threat exists to make paying feel urgent.',
      evidence: extracted.threats[0].context,
      source: 'message',
    });
  }

  /* ---------- Personal data ---------- */
  for (const item of extracted.sensitive) {
    add({
      id: `sensitive_${item.id}`,
      group: 'Personal data',
      state: 'warning',
      weight: item.weight,
      label: `${item.label} requested`,
      detail:
        item.id === 'otp'
          ? 'The message asks for a password, OTP or card detail. No employer needs any of these to hire an intern, and sharing them can empty an account.'
          : `The message asks for ${item.label.toLowerCase()} before any verified hiring step. Identity documents are the raw material for loans and accounts opened in the student’s name.`,
      evidence: item.context,
      source: 'message',
    });
  }

  /* ---------- Related cases (one line, one weight, however many cases match) ---------- */
  const warnedLinks = related.filter((rel) => rel.differentCompany || rel.level === 'high');
  if (warnedLinks.length) {
    related = warnedLinks;
    const weight = Math.max(
      ...related.map((rel) => (rel.reasons.some((r) => r.type === 'upi' || r.type === 'email') ? 4 : 3)),
    );
    const names = related.map((rel) => rel.company || 'unnamed company');
    const anyDifferentCompany = related.some((rel) => rel.differentCompany);
    const strongest = related.reduce((a, b) => (a.strength >= b.strength ? a : b));
    const levelWord = (lvl) => (lvl === 'high' ? 'rated high risk' : lvl === 'caution' ? 'marked caution' : 'rated low risk');
    const perCase = related
      .map((rel) => `${rel.company || 'Unnamed company'} (${levelWord(rel.level)}): ${rel.reasons.map((r) => r.label).join(', ')}`)
      .join('. ');
    add({
      id: 'linked_cases',
      group: 'Related cases',
      state: 'warning',
      weight,
      label:
        related.length === 1
          ? anyDifferentCompany
            ? 'Same sender details as an offer under a different company name'
            : `Linked to an earlier case: ${names[0]}`
          : `${related.length} earlier cases share details with this one`,
      detail: `${perCase}. ${anyDifferentCompany ? 'One offer under a new company name using the same payment handle is the pattern this tool exists to catch. ' : ''}The closest match shares ${strongest.reasons.map((r) => r.label.toLowerCase()).join(' and ')}.`,
      evidence: related.map((rel) => rel.reasons.map((r) => r.label).join(' · ')).join(' | '),
      source: 'case log',
    });
  }

  return out;
}
