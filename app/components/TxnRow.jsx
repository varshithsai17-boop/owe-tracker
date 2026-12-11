'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { formatMoney, formatDate } from '@/app/lib/format';
import {
  setStatus,
  deleteTransaction,
  updateTransaction,
  restoreTransaction,
} from '@/app/lib/actions';
import { IconCheck, IconUndo, IconEdit, IconTrash, IconNote } from './Icons';
import { useToast } from './Toast';

function BtnLabel({ icon, children }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {icon}
      {children}
    </span>
  );
}

const THRESHOLD = 72; // px past which a swipe commits
const MAX = 132; // rubber-band cap

export default function TxnRow({ txn }) {
  const router = useRouter();
  const toast = useToast();
  const label = txn.description || 'Owe';
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [confirmDel, setConfirmDel] = useState(false);

  const paid = txn.status === 'paid';
  const neg = Number(txn.amount) < 0;

  // ---- swipe state ----
  const [dx, setDx] = useState(0);
  const [snap, setSnap] = useState(true); // apply transition when true
  const [removing, setRemoving] = useState(false);
  const drag = useRef({ active: false, x0: 0, y0: 0, axis: null, moved: false, id: null });

  // ---- edit fields ----
  const [amount, setAmount] = useState(String(Math.abs(Number(txn.amount))));
  const [eneg, setEneg] = useState(neg);
  const [desc, setDesc] = useState(txn.description || '');
  const [date, setDate] = useState(String(txn.txn_date).slice(0, 10));
  const [err, setErr] = useState('');

  function toggleStatus() {
    const wasPaid = paid;
    start(async () => {
      await setStatus(txn.id, wasPaid ? 'pending' : 'paid');
      router.refresh();
      toast.show(wasPaid ? `${label} marked pending` : `${label} paid`, {
        undo: async () => {
          await setStatus(txn.id, wasPaid ? 'paid' : 'pending');
          router.refresh();
        },
      });
    });
  }

  function remove() {
    setRemoving(true);
    const snapshot = { ...txn };
    start(async () => {
      await deleteTransaction(txn.id);
      router.refresh();
      toast.show(`${label} deleted`, {
        undo: async () => {
          await restoreTransaction(snapshot);
          router.refresh();
        },
      });
    });
  }

  function saveEdit() {
    setErr('');
    const raw = parseFloat(amount);
    if (!Number.isFinite(raw) || raw === 0) {
      setErr('Enter a non-zero amount.');
      return;
    }
    const prev = {
      amount: Number(txn.amount),
      description: txn.description || '',
      date: String(txn.txn_date).slice(0, 10),
    };
    start(async () => {
      const res = await updateTransaction(txn.id, {
        amount: eneg ? -Math.abs(raw) : Math.abs(raw),
        description: desc,
        date,
      });
      if (res?.error) {
        setErr(res.error);
        return;
      }
      setEditing(false);
      setOpen(false);
      router.refresh();
      toast.show(`${label} updated`, {
        undo: async () => {
          await updateTransaction(txn.id, prev);
          router.refresh();
        },
      });
    });
  }

  // ---- pointer / swipe handlers (on the row header only) ----
  function onPointerDown(e) {
    if (editing || pending) return;
    drag.current = { active: true, x0: e.clientX, y0: e.clientY, axis: null, moved: false, id: e.pointerId };
    setSnap(false);
  }
  function onPointerMove(e) {
    const d = drag.current;
    if (!d.active) return;
    const mx = e.clientX - d.x0;
    const my = e.clientY - d.y0;
    if (d.axis === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) {
      d.axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
      if (d.axis === 'x') {
        try {
          e.currentTarget.setPointerCapture(d.id);
        } catch {}
      }
    }
    if (d.axis !== 'x') return;
    d.moved = true;
    let v = mx;
    if (v > MAX) v = MAX + (v - MAX) * 0.25;
    if (v < -MAX) v = -MAX + (v + MAX) * 0.25;
    setDx(v);
  }
  function onPointerEnd() {
    const d = drag.current;
    if (!d.active) return;
    const wasTap = !d.moved && d.axis !== 'y';
    const v = dx;
    d.active = false;
    setSnap(true);

    if (v >= THRESHOLD) {
      setDx(0);
      toggleStatus();
    } else if (v <= -THRESHOLD) {
      setDx(-(typeof window !== 'undefined' ? window.innerWidth : 400));
      remove();
    } else {
      setDx(0);
      if (wasTap) setOpen((o) => !o);
    }
  }

  const dir = dx > 0 ? 'paid' : dx < 0 ? 'delete' : null;
  const bgStyle =
    dir === 'paid'
      ? { background: 'var(--accent-strong)', justifyContent: 'flex-start', color: '#04241a' }
      : dir === 'delete'
      ? { background: 'var(--danger)', justifyContent: 'flex-end', color: '#2a0e18' }
      : { background: 'transparent' };

  return (
    <div
      className={'txn' + (paid ? ' paid' : '')}
      style={
        removing
          ? { maxHeight: 0, opacity: 0, marginBottom: -8, transition: 'all 0.2s ease', overflow: 'hidden' }
          : undefined
      }
    >
      <div className="swipe">
        <div className="swipe-bg" style={bgStyle}>
          {dir === 'paid' ? (
            <span className="swipe-action">
              {paid ? <IconUndo size={18} /> : <IconCheck size={18} />}
              {paid ? 'Mark pending' : 'Mark paid'}
            </span>
          ) : dir === 'delete' ? (
            <span className="swipe-action">
              Delete
              <IconTrash size={18} />
            </span>
          ) : null}
        </div>

        <div
          className={'swipe-fg' + (snap ? ' snap' : '')}
          style={{ transform: `translateX(${dx}px)` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <div className="txn-main">
            <div className="txn-info">
              <div className={'txn-desc' + (txn.description ? '' : ' none')}>
                {txn.description || 'No description'}
              </div>
              <div className="txn-meta">
                <span>{formatDate(txn.txn_date)}</span>
                {txn.kind === 'payment' ? <span className="pill pill-pay">Settle-up</span> : null}
                <span className={'pill ' + (paid ? 'pill-paid' : 'pill-pending')}>
                  {paid ? 'Paid' : 'Pending'}
                </span>
                {txn.note ? (
                  <span title={txn.note} style={{ display: 'inline-flex', color: 'var(--faint)' }}>
                    <IconNote size={13} />
                  </span>
                ) : null}
              </div>
            </div>
            <div className={'txn-amt ' + (neg ? 'amt-neg' : 'amt-pos')}>{formatMoney(txn.amount)}</div>
          </div>
        </div>
      </div>

      {open && !editing ? (
        <div className="txn-actions">
          <button className="btn btn-ghost btn-sm" onClick={toggleStatus} disabled={pending}>
            {paid ? (
              <BtnLabel icon={<IconUndo size={15} />}>Mark pending</BtnLabel>
            ) : (
              <BtnLabel icon={<IconCheck size={15} />}>Mark paid</BtnLabel>
            )}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)} disabled={pending}>
            <BtnLabel icon={<IconEdit size={15} />}>Edit</BtnLabel>
          </button>
          {confirmDel ? (
            <button className="btn btn-danger btn-sm" onClick={remove} disabled={pending}>
              Really delete?
            </button>
          ) : (
            <button
              className="btn btn-danger btn-sm"
              onClick={() => setConfirmDel(true)}
              disabled={pending}
            >
              <BtnLabel icon={<IconTrash size={15} />}>Delete</BtnLabel>
            </button>
          )}
        </div>
      ) : null}

      {open && editing ? (
        <div className="txn-edit">
          {err ? <div className="form-error">{err}</div> : null}
          <div className="field">
            <label>Amount</label>
            <div className="amount-row">
              <button
                type="button"
                className={'sign-toggle' + (eneg ? ' neg' : '')}
                onClick={() => setEneg((v) => !v)}
              >
                {eneg ? '−' : '+'}
              </button>
              <input
                className="input"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
              />
            </div>
          </div>
          <div className="field">
            <label>Description</label>
            <input className="input" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </div>
          <div className="field">
            <label>Date</label>
            <input
              className="input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="btn-row">
            <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)} disabled={pending}>
              Cancel
            </button>
            <button className="btn btn-primary btn-sm" onClick={saveEdit} disabled={pending}>
              {pending ? <span className="spin" /> : 'Save'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
