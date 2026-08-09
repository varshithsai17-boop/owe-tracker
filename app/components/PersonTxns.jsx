'use client';

import { useMemo, useState } from 'react';
import TxnRow from './TxnRow';
import AddOweSheet from './AddOweSheet';

const TABS = [
  { key: 'outstanding', label: 'Outstanding' },
  { key: 'all', label: 'All' },
  { key: 'paid', label: 'Paid' },
];

export default function PersonTxns({ personId, personName, txns, people }) {
  const [tab, setTab] = useState('outstanding');
  const [showAdd, setShowAdd] = useState(false);

  const list = useMemo(() => {
    if (tab === 'outstanding') return txns.filter((t) => t.status === 'pending');
    if (tab === 'paid') return txns.filter((t) => t.status === 'paid');
    return txns;
  }, [tab, txns]);

  return (
    <>
      <div className="section" style={{ marginTop: 14 }}>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          + Add owe for {personName}
        </button>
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

      {list.length ? (
        <>
          <p className="swipe-hint">Swipe a row → to mark paid · ← to delete</p>
          <div className="txns">
            {list.map((t) => (
              <TxnRow key={t.id} txn={t} />
            ))}
          </div>
        </>
      ) : (
        <div className="empty">
          <p>No {tab === 'all' ? '' : tab} transactions.</p>
        </div>
      )}

      {showAdd ? (
        <AddOweSheet
          people={people}
          initialPersonId={personId}
          onClose={() => setShowAdd(false)}
        />
      ) : null}
    </>
  );
}
