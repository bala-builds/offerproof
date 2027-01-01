'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getCaseLocal } from '../lib/client-store';
import CaseReport from './CaseReport';

export default function ClientCase({ id }) {
  const [record, setRecord] = useState(undefined);

  useEffect(() => {
    setRecord(getCaseLocal(id));
  }, [id]);

  if (record === undefined) {
    return <div className="shell" style={{ padding: '56px 0 80px' }}><p className="muted">Opening the case…</p></div>;
  }

  if (record === null) {
    return (
      <div className="shell" style={{ padding: '56px 0 80px', maxWidth: 640 }}>
        <h1 style={{ fontSize: '2rem' }}>That case is not in this browser</h1>
        <p className="lede" style={{ marginTop: 12 }}>
          In the deployed build each visitor keeps their own cases in this browser, so a link from another device opens
          nothing. Run the offer again, or open one of the sample cases in the log.
        </p>
        <p style={{ marginTop: 20 }}><Link className="button" href="/cases">See the case log</Link></p>
      </div>
    );
  }

  return <CaseReport record={record} />;
}
