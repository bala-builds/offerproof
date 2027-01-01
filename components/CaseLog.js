'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

const TONE = { high: 'risk', caution: 'caution', low: 'clear', clear: 'clear', insufficient: 'unknown' };
const LEVELS = [
  ['all', 'All'],
  ['high', 'High risk'],
  ['caution', 'Caution'],
  ['clear', 'Clear'],
];

export default function CaseLog({ cases, levelCopy }) {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('all');

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return cases.filter((c) => {
      const levelOk =
        level === 'all' ||
        (level === 'clear' ? ['clear', 'low'].includes(c.level) : c.level === level);
      if (!levelOk) return false;
      if (!needle) return true;
      const hay = [c.extracted?.company, c.extracted?.role, c.id, c.extracted?.recruiterEmail, ...(c.extracted?.upiIds || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [cases, q, level]);

  return (
    <>
      <div className="log-tools">
        <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company, role, UPI or case id" aria-label="Search cases" />
        {LEVELS.map(([key, label]) => (
          <button key={key} type="button" className="chip" data-on={level === key} onClick={() => setLevel(key)}>
            {label}
          </button>
        ))}
        <span className="tiny muted">{shown.length} of {cases.length}</span>
      </div>

      {shown.length ? (
        <div className="case-list">
          {shown.map((c) => (
            <Link key={c.id} href={`/case/${c.id}`} className="case-row">
              <span>
                <span className="company">{c.extracted?.company || 'Unnamed company'}</span>
                {c.isSample && <span className="chip sample" style={{ marginLeft: 8 }}>sample</span>}
                {c.related?.length > 0 && <span className="chip" style={{ marginLeft: 6 }}>{c.related.length} linked</span>}
              </span>
              <span className="role">{c.extracted?.role || 'Role not stated'}</span>
              <span className={`chip ${TONE[c.level] || 'unknown'}`}>{levelCopy[c.level]?.label || c.level}</span>
              <span className="meta">{new Date(c.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {c.id}</span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty">Nothing matches that search. Clear it to see every case.</div>
      )}
    </>
  );
}
