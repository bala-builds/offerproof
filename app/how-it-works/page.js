import Link from 'next/link';

export const metadata = { title: 'How OfferProof works' };

const RULES = [
  ['Payment is a condition of selection', '+3', '“Pay ₹999 to confirm your seat.”'],
  ['Refundable fee before joining', '+2', '“Fully refundable after joining.”'],
  ['Payment to a personal UPI ID', '+3', 'nexora.hr@ybl'],
  ['Deadline under an hour', '+3', '“within 10 minutes”'],
  ['Seat-loss threat', '+2', '“your seat will be released”'],
  ['Aadhaar / PAN / bank details', '+3', 'asked before any verified step'],
  ['OTP, card or password', '+4', 'never needed to hire an intern'],
  ['Recruiter on free mail', '+3', 'hr.company@gmail.com'],
  ['Recruiter domain ≠ company domain', '+3', 'mail from another domain'],
  ['Domain registered under 90 days ago', '+3', 'from the public RDAP registry'],
  ['Submitted site does not load', '+2', 'the domain does not resolve'],
  ['Same UPI / phone / wording as another case', '+3 to +4', 'cross-case linking'],
];

export default function HowItWorks() {
  return (
    <div className="shell" style={{ maxWidth: 900 }}>
      <section style={{ padding: '56px 0 10px', maxWidth: 760 }}>
        <h1 style={{ fontSize: 'clamp(2.1rem, 4vw, 3rem)' }}>Rules decide. The model only reads.</h1>
        <p className="lede" style={{ marginTop: 16 }}>
          OfferProof never asks a model whether an offer is fake. Fixed rules score the evidence, and every line in a
          report names what was checked and where the fact came from.
        </p>
      </section>

      <section className="section" style={{ marginTop: 30 }}>
        <h2 style={{ marginBottom: 14 }}>The five checks</h2>
        <div>
          <ol className="steps">
            <li><strong>Read the details.</strong> Company, role, stipend, deadline, recruiter email, payment request and identifiers are pulled from pasted text, a PDF text layer, or a screenshot read by OCR in the browser. Telugu, English and mixed messages are supported.</li>
            <li><strong>Check the company and website.</strong> The site is fetched: does it load, does it mention the company, is there a careers page, how old is the domain in the public registry.</li>
            <li><strong>Check the recruiter separately.</strong> A real company’s name can sit in a message sent from a Gmail address. The email domain is compared with the company domain, checked for mail records, and flagged if it is a near-miss spelling.</li>
            <li><strong>Read payment and pressure.</strong> A fee that is only mentioned is not flagged. A fee that is a condition of selection, tied to a deadline, or sent to a personal UPI handle is.</li>
            <li><strong>Compare with earlier cases.</strong> Every submission is stored, then matched on UPI ID, phone number, recruiter email and wording. The same handle under two company names is the strongest signal this tool produces.</li>
          </ol>
        </div>
      </section>

      <section className="section">
        <h2 style={{ marginBottom: 14 }}>How the score is built</h2>
        <div style={{ borderTop: '1px solid var(--rule)' }}>
          <table className="details-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th style={{ paddingLeft: 20 }}>Rule</th>
                <th>Weight</th>
                <th>Example</th>
              </tr>
            </thead>
            <tbody>
              {RULES.map(([rule, weight, example]) => (
                <tr key={rule}>
                  <td style={{ paddingLeft: 20 }}>{rule}</td>
                  <td className="mono">{weight}</td>
                  <td className="small muted">{example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          8 or more is “high risk signals”, 4 to 7 is “caution advised”, 1 to 3 is “mostly clear”, 0 is “no warning
          signals found”. A link to a case already rated high adds 2.
        </p>
      </section>

      <section className="section">
        <h2 style={{ marginBottom: 14 }}>What it cannot do</h2>
        <div>
          <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8, color: 'var(--ink-2)' }}>
            <li><strong>Company registration:</strong> there is no free MCA lookup, so registration is always reported as unverified. A CIN or GSTIN is checked for format and checksum, which proves the number is well formed, not that the company owns it.</li>
            <li><strong>Domain age is a signal, not proof:</strong> new domains are common in scams, and new companies are real too.</li>
            <li><strong>Linking needs volume:</strong> the cross-case match is only as good as the cases already in the log.</li>
            <li><strong>OCR is imperfect:</strong> Telugu recognition is slower and less accurate than English, and every OCR result is editable before it is checked.</li>
            <li><strong>No model key needed:</strong> extraction is deterministic. A model can be added later to read messier text, but it would only extract; the rules would still decide.</li>
          </ul>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 60 }}>
        <h2 style={{ marginBottom: 14 }}>Your data</h2>
        <div>
          <p className="small" style={{ color: 'var(--ink-2)' }}>
            Submissions are stored on this server so that later cases can be compared with them. Screenshots are read in
            the browser and never uploaded; only the recognised text is sent. The three sample cases in the log are
            labelled sample data.
          </p>
          <div className="toolbar" style={{ marginTop: 16 }}>
            <Link className="button" href="/">Check an offer</Link>
            <Link className="button secondary" href="/cases">Case log</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
