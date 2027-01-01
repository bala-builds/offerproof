import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="shell" style={{ padding: '80px 0 120px', maxWidth: 720 }}>
      <p className="label">Page not found</p>
      <h1 style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.8rem)' }}>That page is not here</h1>
      <p className="lede" style={{ marginTop: 14 }}>
        The case may have been cleared, or the link was mistyped. Every check that has run is in the case log.
      </p>
      <div className="toolbar" style={{ marginTop: 22 }}>
        <Link className="button" href="/">Check an offer</Link>
        <Link className="button secondary" href="/cases">Open the case log</Link>
      </div>
    </div>
  );
}
