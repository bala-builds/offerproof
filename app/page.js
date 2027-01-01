import Link from 'next/link';
import SubmitForm from '../components/SubmitForm';
import { listCases } from '../lib/store';
import { LEVEL_COPY } from '../lib/score';

export const dynamic = 'force-dynamic';

const TONE = { high: 'risk', caution: 'caution', low: 'clear', clear: 'clear', insufficient: 'unknown' };

export default async function Home() {
  const cases = await listCases();
  const recent = cases.slice(0, 5);

  return (
    <div className="shell">
      <section className="hero">
        <div className="hero-copy">
          <h1>Check the offer before you pay.</h1>
          <p className="lede">
            Paste the message, add the screenshot, or give the careers link. OfferProof reads the details, checks the
            company, the website and the recruiter, and writes down what it could confirm and what it could not.
          </p>
        </div>

        <figure className="marked">
          <blockquote>
            <p>Dear Candidate,</p>
            <p>
              You have been selected for the Data Entry Intern role at BrightPath Infotech Solutions. To confirm your
              seat, pay a <mark>registration fee of ₹1,500 within 30 minutes</mark> to UPI <mark>nexora.hr@ybl</mark>.
            </p>
            <p>Send a photo of your <mark>Aadhaar card</mark> and your bank passbook for onboarding.</p>
          </blockquote>
          <figcaption>
            The three phrases the rules picked out of this message: a fee tied to a deadline, a personal payment handle,
            and identity documents before any verified step. It is the second sample case in the log.
          </figcaption>
        </figure>
      </section>

      <div className="home-grid">
        <SubmitForm />

        <aside>
          <h2 style={{ fontSize: '1.35rem', marginBottom: 6 }}>Every fact gets one of three states</h2>
          <p className="small muted" style={{ marginBottom: 6 }}>
            A report never calls an offer fake. It says what held, what looks wrong, and what stayed unchecked.
          </p>
          <div className="states">
            <div className="state-item">
              <span className="state-name"><span className="dot verified" />Verified</span>
              <p>Checked and it held: the site loaded, the mail records exist, the domain is old, or no fee was asked.</p>
            </div>
            <div className="state-item">
              <span className="state-name"><span className="dot warning" />Warning signal</span>
              <p>A pattern real offers do not show: a fee to hold a seat, a personal UPI handle, a ten minute deadline.</p>
            </div>
            <div className="state-item">
              <span className="state-name"><span className="dot could_not_check" />Could not check</span>
              <p>A named gap, not a guess: company registration the registry does not return, a role the careers page does not list.</p>
            </div>
          </div>
          <p className="small muted" style={{ marginTop: 16 }}>
            The rules decide the score, so the same message always gives the same report. The screenshot is read in your
            browser and never uploaded.
          </p>
        </aside>
      </div>

      <section className="recent">
        <div className="recent-head">
          <h2>Recent checks</h2>
          <Link href="/cases" className="small">See the whole case log</Link>
        </div>
        {recent.length ? (
          <div className="case-list">
            {recent.map((c) => (
              <Link key={c.id} href={`/case/${c.id}`} className="case-row">
                <span>
                  <span className="company">{c.extracted?.company || 'Unnamed company'}</span>
                  {c.isSample && <span className="chip sample" style={{ marginLeft: 8 }}>sample</span>}
                </span>
                <span className="role">{c.extracted?.role || 'Role not stated'}</span>
                <span className={`chip ${TONE[c.level] || 'unknown'}`}>{LEVEL_COPY[c.level]?.label || c.level}</span>
                <span className="meta">{new Date(c.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty">No checks yet. Paste a message above and the first report lands here.</div>
        )}
        <p className="tiny muted" style={{ marginTop: 18 }}>
          The three sample cases are marked in the case log. They are constructed examples, not real offers, and the
          company checks inside them were run live when they were created.
        </p>
      </section>
    </div>
  );
}
