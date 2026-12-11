'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import TxnRow from './TxnRow';
import AddOweSheet from './AddOweSheet';
import SettleSheet from './SettleSheet';
import { undoSettlement } from '@/app/lib/actions';
import { formatMoney, formatDate } from '@/app/lib/format';
import { useToast } from './Toast';

const TABS = [
  { key: 'outstanding', label: 'Outstanding' },
  { key: 'all', label: 'All' },
  { key: 'paid', label: 'Paid' },
];

export default function PersonTxns({ personId, personName, txns, people, current, settlements = [] }) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState('outstanding');
  const [showAdd, setShowAdd] = useState(false);
  const [showSettle, setShowSettle] = useState(false);
  const [busy, start] = useTransition();

  const list = useMemo(() => {
    if (tab === 'outstanding') return txns.filter((t) => t.status === 'pending');
    if (tab === 'paid') return txns.filter((t) => t.status === 'paid');
    return txns;
  }, [tab, txns]);

  const hasBalance = Math.round(Number(current) * 100) !== 0;

  function undo(s) {
    start(async () => {
      const res = await undoSettlement(s.id);
      if (res?.error) {
        toast.show(res.error);
        return;
      }
      router.refresh();
      toast.show(`Settle-up of ${formatMoney(Math.abs(s.amount))} undone`);
    });
  }

  return (
    <>
      <div className="section" style={{ marginTop: 14 }}>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            + Add owe
          </button>
          <button className="btn btn-ghost" onClick={() => setShowSettle(true)} disabled={!hasBalance}>
            Settle up
          </button>
        </div>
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

      {settlements.length ? (
        <>
          <div className="section-head">
            <span className="section-title">Settle-ups</span>
          </div>
          <div className="people">
            {settlements.map((s) => {
              const inbound = Number(s.amount) > 0;
              return (
                <div className="person-card" key={s.id} style={{ cursor: 'default' }}>
                  <div className="person-main">
                    <div className="person-name">
                      {inbound ? `${personName} paid you` : `You paid ${personName}`}{' '}
                      <strong>{formatMoney(Math.abs(s.amount))}</strong>
                    </div>
                    <div className="person-cap" style={{ marginTop: 2 }}>
                      {formatDate(s.settled_on)}
                      {s.method ? ` · ${s.method}` : ''}
                      {s.full_settle ? ' · settled in full' : ' · partial'}
                      {s.note ? ` · ${s.note}` : ''}
                    </div>
                  </div>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ width: 'auto', padding: '8px 14px' }}
                    onClick={() => undo(s)}
                    disabled={busy}
                  >
                    Undo
                  </button>
                </div>
              );
            })}
          </div>
        </>
      ) : null}

      {showAdd ? (
        <AddOweSheet people={people} initialPersonId={personId} onClose={() => setShowAdd(false)} />
      ) : null}

      {showSettle ? (
        <SettleSheet
          balances={[{ id: personId, name: personName, owed: current }]}
          initialPersonId={personId}
          onClose={() => setShowSettle(false)}
        />
      ) : null}
    </>
  );
}
