'use client';

import { useEffect, useState } from 'react';
import { loadCases } from '../lib/client-store';
import { LEVEL_COPY } from '../lib/score';
import CaseLog from './CaseLog';

export default function ClientCases() {
  const [cases, setCases] = useState(null);

  useEffect(() => {
    setCases(loadCases());
  }, []);

  if (!cases) return <div style={{ paddingBottom: 60 }}><p className="muted">Opening the case log…</p></div>;

  const samples = cases.filter((c) => c.isSample).length;

  return (
    <>
      <section style={{ padding: '42px 0 6px' }}>
        <h1 style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.4rem)' }}>Every offer that has been checked</h1>
        <p className="lede" style={{ marginTop: 12 }}>
          {cases.length} cases, {samples} of them sample data. New submissions are compared against everything here,
          which is how the same UPI ID or the same wording shows up under a second company name.
        </p>
      </section>
      <div style={{ paddingBottom: 60 }}>
        <CaseLog cases={cases} levelCopy={LEVEL_COPY} />
      </div>
    </>
  );
}
