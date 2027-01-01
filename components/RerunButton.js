'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { isBrowserStore, loadCases, saveCaseLocal } from '../lib/client-store';

export default function RerunButton({ text, company, website, kind }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function rerun() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          text,
          company,
          website,
          kind,
          existing: isBrowserStore ? loadCases().slice(0, 40) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'The check failed.');
      if (isBrowserStore && data.record) saveCaseLocal(data.record);
      router.push(`/case/${data.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <button className="button secondary small" type="button" onClick={rerun} disabled={busy}>
        {busy ? 'Running…' : 'Run this again as a new case'}
      </button>
      {error && <span className="error" style={{ marginTop: 0 }}>{error}</span>}
    </span>
  );
}
