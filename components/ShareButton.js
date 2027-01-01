'use client';

import { useState } from 'react';

export default function ShareButton({ caseId }) {
  const [label, setLabel] = useState('Copy link');

  async function copy() {
    try {
      const url = `${window.location.origin}/case/${caseId}`;
      if (navigator.share) {
        await navigator.share({ title: `OfferProof ${caseId}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setLabel('Copied');
      setTimeout(() => setLabel('Copy link'), 1800);
    } catch {
      setLabel('Copy failed');
      setTimeout(() => setLabel('Copy link'), 1800);
    }
  }

  return (
    <button className="button secondary small no-print" type="button" onClick={copy}>
      {label}
    </button>
  );
}
