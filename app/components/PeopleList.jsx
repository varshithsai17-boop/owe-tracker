'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatMoney } from '@/app/lib/format';
import { avatarColor, initials } from '@/app/lib/ui';
import { IconSearch, IconCheckCircle } from './Icons';

export default function PeopleList({ rows, overall }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('biggest'); // 'biggest' | 'oldest'

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = s ? rows.filter((r) => r.name.toLowerCase().includes(s)) : rows.slice();
    if (sort === 'oldest') {
      list.sort((a, b) => (b.ageDays || 0) - (a.ageDays || 0) || b.owed - a.owed);
    }
    return list;
  }, [q, rows, sort]);

  const overdue = rows.filter((r) => r.owed > 0 && (r.ageDays || 0) >= 30).length;

  if (!rows.length) {
    return (
      <div className="empty">
        <div className="empty-ico"><IconCheckCircle size={44} stroke={1.6} /></div>
        <h3>All settled up</h3>
        <p>Nobody owes you right now. Tap “Add Owe” to record one.</p>
      </div>
    );
  }

  // Percentage share of the total owed, for the bar + caption.
  const share = (owed) => (overall > 0 ? (owed / overall) * 100 : 0);

  return (
    <>
      <div className="search">
        <span className="search-ico"><IconSearch size={18} /></span>
        <input
          placeholder="Search people…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="section-head">
        <span className="section-title">
          Who owes you{overdue ? ` · ${overdue} waiting 30+ days` : ''}
        </span>
      </div>
      <div className="filters" style={{ marginTop: 0 }}>
        <button className={'filter-tab' + (sort === 'biggest' ? ' active' : '')} onClick={() => setSort('biggest')}>
          Biggest
        </button>
        <button className={'filter-tab' + (sort === 'oldest' ? ' active' : '')} onClick={() => setSort('oldest')}>
          Oldest
        </button>
      </div>

      <div className="people">
        {filtered.map((r) => {
          const pct = share(r.owed);
          const barPct = r.owed > 0 ? Math.max(4, Math.min(100, Math.round(pct))) : 0;
          return (
            <Link href={`/person/${r.id}`} key={r.id} className="person-card">
              <div className="avatar" style={{ background: avatarColor(r.name) }}>
                {initials(r.name)}
              </div>
              <div className="person-main">
                <div className="person-name">{r.name}</div>
                {r.owed > 0 ? (
                  <>
                    <div className="person-bar">
                      <span style={{ width: barPct + '%' }} />
                    </div>
                    <div className="person-cap">
                      {Math.round(pct)}% of total
                      {r.ageDays >= 30 ? (
                        <span className="age-flag"> · waiting {r.ageDays} days</span>
                      ) : r.ageDays >= 7 ? (
                        ` · ${r.ageDays} days`
                      ) : (
                        ''
                      )}
                    </div>
                  </>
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
