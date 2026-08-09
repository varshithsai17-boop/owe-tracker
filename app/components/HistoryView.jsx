'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatMoney, formatDateShort } from '@/app/lib/format';
import { avatarColor, initials } from '@/app/lib/ui';
import { IconSearch, IconHistory } from './Icons';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'paid', label: 'Paid' },
];

export default function HistoryView({ txns }) {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('all');

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return txns.filter((t) => {
      if (tab === 'pending' && t.status !== 'pending') return false;
      if (tab === 'paid' && t.status !== 'paid') return false;
      if (!s) return true;
      return (
        t.personName.toLowerCase().includes(s) ||
        (t.description || '').toLowerCase().includes(s)
      );
    });
  }, [q, tab, txns]);

  const pendingTotal = useMemo(
    () =>
      filtered
        .filter((t) => t.status === 'pending')
        .reduce((sum, t) => sum + Number(t.amount), 0),
    [filtered]
  );

  return (
    <>
      <div className="stat-strip">
        <div className="stat">
          <div className="s-label">Showing</div>
          <div className="s-val">{filtered.length}</div>
        </div>
        <div className="stat">
          <div className="s-label">Pending in view</div>
          <div className="s-val">{formatMoney(pendingTotal)}</div>
        </div>
      </div>

      <div className="search">
        <span className="search-ico"><IconSearch size={18} /></span>
        <input
          placeholder="Search person or description…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="filters">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={'filter-tab' + (tab === t.key ? ' active' : '')}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length ? (
        <div className="hist-group">
          {filtered.map((t) => {
            const paid = t.status === 'paid';
            const neg = Number(t.amount) < 0;
            return (
              <Link href={`/person/${t.person_id}`} key={t.id} className="hist-row">
                <div className="hist-av" style={{ background: avatarColor(t.personName) }}>
                  {initials(t.personName)}
                </div>
                <div className="hist-mid">
                  <div className="hist-top">
                    <span className="hist-name">{t.personName}</span>
                    <span className="hist-desc">{t.description || 'No description'}</span>
                  </div>
                  <div className="hist-sub">
                    <span>{formatDateShort(t.txn_date)}</span>
                    <span className={'pill ' + (paid ? 'pill-paid' : 'pill-pending')}>
                      {paid ? 'Paid' : 'Pending'}
                    </span>
                  </div>
                </div>
                <div
                  className={
                    'hist-amt ' + (neg ? 'amt-neg' : 'amt-pos') + (paid ? ' paid' : '')
                  }
                >
                  {formatMoney(t.amount)}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <div className="empty-ico"><IconHistory size={44} stroke={1.6} /></div>
          <h3>Nothing here yet</h3>
          <p>Transactions you add will show up here.</p>
        </div>
      )}
    </>
  );
}
