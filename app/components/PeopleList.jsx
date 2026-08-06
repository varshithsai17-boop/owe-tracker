'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatMoney } from '@/app/lib/format';
import { avatarColor, initials } from '@/app/lib/ui';

export default function PeopleList({ rows, topOwed }) {
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) => r.name.toLowerCase().includes(s));
  }, [q, rows]);

  if (!rows.length) {
    return (
      <div className="empty">
        <div className="big">🎉</div>
        <h3>All settled up</h3>
        <p>Nobody owes you right now. Tap “Add Owe” to record one.</p>
      </div>
    );
  }

  return (
    <>
      <div className="search">
        <span className="search-ico">🔍</span>
        <input
          placeholder="Search people…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="section-head">
        <span className="section-title">Who owes you</span>
      </div>

      <div className="people">
        {filtered.map((r, i) => {
          const isTop = r.owed > 0 && r.owed === topOwed;
          const pct = topOwed > 0 ? Math.max(6, Math.round((r.owed / topOwed) * 100)) : 0;
          return (
            <Link
              href={`/person/${r.id}`}
              key={r.id}
              className={'person-card' + (isTop ? ' is-top' : '')}
            >
              <div className="avatar" style={{ background: avatarColor(r.name) }}>
                {initials(r.name)}
              </div>
              <div className="person-main">
                <div className="person-name">
                  {r.name}
                  {isTop ? <span className="rank">Top</span> : null}
                </div>
                {r.owed > 0 ? (
                  <div className="person-bar">
                    <span style={{ width: pct + '%' }} />
                  </div>
                ) : null}
              </div>
              <div className={'person-amt ' + (r.owed < 0 ? 'amt-neg' : 'amt-pos')}>
                {formatMoney(r.owed)}
              </div>
              <span className="chev">›</span>
            </Link>
          );
        })}
        {!filtered.length ? (
          <div className="empty">
            <p>No one matches “{q}”.</p>
          </div>
        ) : null}
      </div>
    </>
  );
}
