'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import AddOweSheet from './AddOweSheet';
import SettleSheet from './SettleSheet';
import { setUnsureStatus } from '@/app/lib/actions';
import { formatDate } from '@/app/lib/format';
import { useToast } from './Toast';
import { IconCheckCircle } from './Icons';

export default function UnsureList({ items, people, balances = [] }) {
  const router = useRouter();
  const toast = useToast();
  const [adding, setAdding] = useState(null);
  const [settling, setSettling] = useState(false);
  const [pending, start] = useTransition();

  function markDone(item) {
    start(async () => {
      await setUnsureStatus(item.id, 'resolved');
      router.refresh();
      toast.show('Marked as done', {
        undo: async () => {
          await setUnsureStatus(item.id, 'open');
          router.refresh();
        },
      });
    });
  }

  if (!items.length) {
    return (
      <div className="empty">
        <div className="empty-ico">
          <IconCheckCircle size={44} stroke={1.6} />
        </div>
        <h3>Nothing unsure</h3>
        <p>Every WhatsApp message was clear. Anything the sync can’t read will show up here.</p>
      </div>
    );
  }

  return (
    <>
      <p className="swipe-hint" style={{ margin: '8px 16px 12px', textAlign: 'left' }}>
        Add the owe yourself if there is one, then tap Done. Tap Done straight away if it isn’t an owe.
      </p>
      <div className="unsure-list">
        {items.map((it) => (
          <div className="unsure-card" key={it.id}>
            <div className="unsure-top">
              <span className={'pill ' + (it.kind === 'payment' ? 'pill-paid' : 'pill-pending')}>
                {it.kind === 'payment' ? 'Payment?' : 'Unclear'}
              </span>
              <span className="unsure-when">
                {formatDate(it.msg_date)}
                {it.msg_time ? ` · ${it.msg_time}` : ''}
              </span>
            </div>
            <div className="unsure-text">“{it.text}”</div>
            {it.reason ? <div className="unsure-reason">{it.reason}</div> : null}
            <div className="btn-row">
              {it.kind === 'payment' ? (
                <button className="btn btn-primary btn-sm" onClick={() => setSettling(true)} disabled={pending}>
                  Settle up
                </button>
              ) : (
                <button className="btn btn-primary btn-sm" onClick={() => setAdding(it)} disabled={pending}>
                  Add owe
                </button>
              )}
              <button className="btn btn-ghost btn-sm" onClick={() => markDone(it)} disabled={pending}>
                Done
              </button>
            </div>
          </div>
        ))}
      </div>

      {adding ? (
        <AddOweSheet
          people={people}
          initialDescription={adding.text.slice(0, 60)}
          onClose={() => setAdding(null)}
        />
      ) : null}

      {settling ? <SettleSheet balances={balances} onClose={() => setSettling(false)} /> : null}
    </>
  );
}
