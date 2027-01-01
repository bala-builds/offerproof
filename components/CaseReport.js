'use client';

import Link from 'next/link';
import { LEVEL_COPY } from '../lib/score';
import RerunButton from './RerunButton';
import PrintButton from './PrintButton';
import ShareButton from './ShareButton';

export const dynamic = 'force-dynamic';

const TONE = { high: 'risk', caution: 'caution', low: 'clear', clear: 'clear', insufficient: 'unknown' };
const STATE_LABEL = { verified: 'Verified', warning: 'Warning', could_not_check: 'Unchecked' };

const HIGHLIGHT_RE = /(₹[\d,]+(?:\.\d+)?|Rs\.?\s?[\d,]+|\b[\w.+-]{2,}@[A-Za-z][\w.-]*\b|within\s+\d+\s+(?:minutes?|mins?|hours?|hrs?|days?)|refundable|Aadhaar|PAN\b|OTP\b|UPI|seat will be released|no registration fee)/gi;

function Highlighted({ text = '' }) {
  const parts = String(text).split(HIGHLIGHT_RE);
  return <>{parts.map((part, i) => (i % 2 === 1 ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>))}</>;
}

function dateLabel(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function Finding({ finding }) {
  return (
    <article className="finding">
      <span className={`state-tag ${finding.state}`}>{STATE_LABEL[finding.state]}</span>
      <div>
        <h3>{finding.label}</h3>
        <p>{finding.detail}</p>
        {finding.evidence ? <div className="quote"><Highlighted text={finding.evidence} /></div> : null}
        <div className="source">source · {finding.source}</div>
      </div>
    </article>
  );
}

export default function CaseReport({ record }) {

  const e = record.extracted || {};
  const copy = LEVEL_COPY[record.level] || LEVEL_COPY.clear;
  const tone = TONE[record.level] || 'unknown';
  const warnings = record.findings.filter((f) => f.state === 'warning').sort((a, b) => b.weight - a.weight);
  const verified = record.findings.filter((f) => f.state === 'verified');
  const unknown = record.findings.filter((f) => f.state === 'could_not_check');
  const gaugePct = Math.max(2, Math.min(100, Math.round((record.score / 30) * 100)));

  const paymentLine = e.payment?.mentionsFee && !e.payment?.feeNegated
    ? `${e.payment.amounts?.length ? '₹' + Number(e.payment.amounts[e.payment.amounts.length - 1].value).toLocaleString('en-IN') : 'Money'} requested${e.payment.conditional?.length ? ' as a condition of selection' : ''}`
    : e.payment?.feeNegated
      ? 'States that no fee is charged'
      : 'None found';

  const rows = [
    ['Company', e.company || 'Not identified'],
    ['Role', e.role || 'Not stated'],
    ['Stipend', e.stipend?.label || 'Not stated'],
    ['Deadline', e.deadline?.text || 'None'],
    ['Recruiter email', e.recruiterEmail || 'Not provided'],
    ['Website', e.website || 'Not provided'],
    ['Payment', paymentLine],
    ['UPI ID', (e.upiIds || []).join(', ') || 'None'],
    ['Phone', (e.phones || []).join(', ') || 'None'],
    ['Language', (e.languages || []).join(' + ') || 'English'],
    ['Submitted as', record.kind === 'screenshot' ? 'Screenshot (OCR)' : record.kind === 'pdf' ? 'Offer letter PDF' : record.kind === 'link' ? 'Website link' : 'Pasted text'],
    ['Case', `${record.id} · ${dateLabel(record.createdAt)}`],
  ];

  const site = record.checks?.site;

  return (
    <div className="shell">
      <div className="result-head">
        <div className="breadcrumb">
          <Link href="/cases">← All checks</Link>
          <span>/</span>
          <span>{record.id}</span>
          <span>/</span>
          <span>{dateLabel(record.createdAt)}</span>
          {record.isSample && <span className="chip sample">sample data</span>}
        </div>

        <div className="verdict">
          <div className={`verdict-top ${tone}`}>
            <div>
              <p className="subject">
                {e.company || 'The company is not named in this message'}
                {e.role ? `, for the ${e.role} role` : ''}
              </p>
              <h1>{copy.label}</h1>
              <p className="summary">{copy.summary}</p>
              <div className="toolbar" style={{ marginTop: 18 }}>
                <ShareButton caseId={record.id} />
                <RerunButton text={record.text} company={record.input?.company || ''} website={record.input?.website || ''} kind={record.kind} />
                <PrintButton />
              </div>
            </div>
            <div className="instrument">
              <div className="readout">
                <span className="num">{record.score}</span>
                <span className="of">/ 30</span>
              </div>
              <div className="ticks" role="img" aria-label={`Risk score ${record.score} of 30`}>
                {Array.from({ length: 30 }, (_, i) => (
                  <i key={i} className={i < record.score ? `on ${tone}` : ''} />
                ))}
              </div>
              <div className="scale-labels"><span>0</span><span>10</span><span>20</span><span>30</span></div>
              <div className="counts">
                <div className="count warn"><span className="n">{record.counts.warnings}</span><span className="l">warning signals</span></div>
                <div className="count"><span className="n">{record.counts.unknown}</span><span className="l">could not check</span></div>
                <div className="count ok"><span className="n">{record.counts.verified}</span><span className="l">verified</span></div>
              </div>
            </div>
          </div>
          <div className="verdict-foot">
            <p className="tiny muted" style={{ margin: 0 }}>
              Rules set the score, so the same message always gives the same report. Every line below names what was
              checked and where the fact came from.
            </p>
          </div>
        </div>
      </div>

      <div className="result-grid">
        <div className="sheet">
          {record.level === 'insufficient' ? (
            <section className="section">
              <div className="section-head">
                <h2>What we still need</h2>
                <span className="count-label">one of these is enough</span>
              </div>
              <ol className="steps">
                <li><strong>The recruiter’s email.</strong> The domain is checked against the company and for mail records.</li>
                <li><strong>The offer letter or a screenshot.</strong> That gives the role, stipend, payment request and deadline.</li>
                <li><strong>The company website or careers link.</strong> The site is opened, compared with the company name, and its domain age is read from the public registry.</li>
              </ol>
              <p className="small muted" style={{ marginTop: 14 }}>
                A company name alone cannot be checked for registration in this build, so nothing is scored until one of
                these is added.
              </p>
            </section>
          ) : (
            <>
              <section className="section">
                <div className="section-head">
                  <h2>Warning signals</h2>
                  <span className="count-label">{warnings.length} found</span>
                </div>
                {warnings.length ? warnings.map((f) => <Finding key={f.id} finding={f} />) : (
                  <div className="notice">No warning signals in the checks that ran. That is not proof the offer is genuine; the gaps below say what stayed unverified.</div>
                )}
              </section>

              <section className="section">
                <div className="section-head">
                  <h2>What was verified</h2>
                  <span className="count-label">{verified.length} checks</span>
                </div>
                {verified.length ? verified.map((f) => <Finding key={f.id} finding={f} />) : (
                  <div className="notice">Nothing in this submission could be confirmed. Add the recruiter’s email, the website or the offer letter and run it again.</div>
                )}
              </section>

              <section className="section">
                <div className="section-head">
                  <h2>Could not check</h2>
                  <span className="count-label">{unknown.length} gaps</span>
                </div>
                {unknown.map((f) => <Finding key={f.id} finding={f} />)}
              </section>

              <section className="section">
                <div className="section-head">
                  <h2>What the model noticed</h2>
                  <span className="count-label">
                    {record.ai?.available
                      ? `${(record.ai.notes || []).length} ${(record.ai.notes || []).length === 1 ? 'note' : 'notes'}, does not change the score`
                      : 'not in this report'}
                  </span>
                </div>
                {record.ai?.available ? (
                  <>
                    <p className="small muted" style={{ marginBottom: 12 }}>
                      A model read the message alongside the rules. These are its own observations, shown as written;
                      they never add to or subtract from the score.
                      {record.ai.filled?.length ? ` It filled in ${record.ai.filled.join(' and ')} where the rules found nothing.` : ''}
                    </p>
                    {(record.ai.notes || []).length ? (
                      record.ai.notes.map((n, i) => (
                        <article className="finding" key={i}>
                          <span className="state-tag">AI read</span>
                          <div>
                            <h3>{n.observation}</h3>
                            {n.why ? <p>{n.why}</p> : null}
                          </div>
                        </article>
                      ))
                    ) : (
                      <div className="notice">
                        The model read the message and had nothing to add: no observation of its own beyond the lines
                        above. That is a normal result, not a missing check.
                      </div>
                    )}
                  </>
                ) : (
                  <div className="notice">
                    {record.ai?.reason === 'sample'
                      ? 'The sample cases ship with the rules-only report, so there is no model reading stored for them. Run this message as a new case to see one.'
                      : record.ai?.reason === 'no-binding'
                        ? 'This run has no model binding, so the report is the rules alone. On the deployed site the model reading appears here.'
                        : 'The model reading did not come back for this case, so the report is the rules alone.'}
                  </div>
                )}
              </section>

              <section className="section">
                <div className="section-head">
                  <h2>What to do next</h2>
                  <span className="count-label">in this order</span>
                </div>
                <ol className="steps">
                  <li><strong>Do not pay.</strong> No fee and no documents until the role is confirmed on the company’s own site.</li>
                  <li><strong>Verify on the official site.</strong> Find the company yourself, then apply or ask through its own careers page or published number. Do not use the links in the offer.</li>
                  <li><strong>Report the message.</strong> File it on cybercrime.gov.in or call 1930, and tell your college placement cell.{(e.upiIds || []).length > 0 ? ` The payment handle ${e.upiIds[0]} can be reported with it.` : ''}</li>
                </ol>
              </section>
            </>
          )}

          <section className="section">
            <div className="section-head">
              <h2>Details found</h2>
              <span className="count-label">read from the submission</span>
            </div>
            <table className="details-table">
              <tbody>
                {rows.map(([label, value]) => (
                  <tr key={label}>
                    <th>{label}</th>
                    <td className={/Telugu/.test(String(value)) ? 'telugu' : undefined}>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {site && (
              <p className="tiny muted" style={{ marginTop: 12 }}>
                Website: {site.ok ? `loaded (HTTP ${site.status})` : `did not load — ${site.error}`}
                {site.domain?.ageDays != null ? ` · domain registered ${site.domain.ageDays} days ago` : ' · domain age unavailable'}
                {site.title ? ` · “${site.title}”` : ''}
              </p>
            )}
          </section>

          <section className="section">
            <div className="section-head">
              <h2>The submission</h2>
              <span className="count-label">{record.kind === 'screenshot' ? 'text read by OCR' : 'as submitted'}</span>
            </div>
            <details>
              <summary className="small" style={{ cursor: 'pointer' }}>Show the text this report was built from</summary>
              <pre className="mono" style={{ whiteSpace: 'pre-wrap', marginTop: 12, lineHeight: 1.6, fontSize: '0.76rem' }}>{record.text}</pre>
            </details>
          </section>
        </div>

        <aside className="rail">
          <div className="rail-block">
            <h3>Related cases</h3>
            <p className="small muted" style={{ marginBottom: 12 }}>
              {record.related?.length
                ? 'Earlier submissions sharing a payment handle, a phone number or the same wording.'
                : 'No earlier case shares a UPI ID, phone number or wording with this one.'}
            </p>
            {(record.related || []).map((r) => (
              <Link key={r.caseId} href={`/case/${r.caseId}`} className="linked-card">
                <span className="top">
                  <strong>{r.company}</strong>
                  <span className={`chip ${TONE[r.level] || 'unknown'}`}>{LEVEL_COPY[r.level]?.label || r.level}</span>
                </span>
                {r.role && <span className="small muted">{r.role}</span>}
                <span className="reasons">
                  {r.reasons.map((reason) => <span key={reason.type} className="chip">{reason.label}</span>)}
                </span>
                {r.differentCompany && <span className="why">A different company name with the same sender details. That is the pattern this tool exists to catch.</span>}
              </Link>
            ))}
          </div>

          <div className="rail-block">
            <h3>How the score works</h3>
            <p className="small" style={{ color: 'var(--ink-2)' }}>
              Ten signal types add into a score out of 30. 8 and above is high risk, 4 to 7 caution, 1 to 3 mostly
              clear, 0 no warning signals. A link to a case already rated high adds 2.
            </p>
            <p className="small" style={{ marginTop: 10 }}>
              <Link href="/how-it-works">See every rule and its weight</Link>
            </p>
          </div>

          <div className="notice">
            <strong>What this report does not say.</strong> It does not call the offer fake or genuine. A real company can be
            impersonated and a new company can be honest. Registration is unverified here because there is no free
            registry API, and a site that looks right can belong to someone else.
          </div>
        </aside>
      </div>
    </div>
  );
}
