'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { formatMoney, formatDate } from '@/app/lib/format';
import { setStatus, deleteTransaction, updateTransaction } from '@/app/lib/actions';

export default function TxnRow({ txn }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [confirmDel, setConfirmDel] = useState(false);

  const paid = txn.status === 'paid';
  const neg = Number(txn.amount) < 0;

  // edit fields
  const [amount, setAmount] = useState(String(Math.abs(Number(txn.amount))));
  const [eneg, setEneg] = useState(neg);
  const [desc, setDesc] = useState(txn.description || '');
  const [date, setDate] = useState(String(txn.txn_date).slice(0, 10));
  const [err, setErr] = useState('');

  function toggleStatus() {
    start(async () => {
      await setStatus(txn.id, paid ? 'pending' : 'paid');
      router.refresh();
    });
  }

  function remove() {
    start(async () => {
      await deleteTransaction(txn.id);
      router.refresh();
    });
  }

  function saveEdit() {
    setErr('');
    const raw = parseFloat(amount);
    if (!Number.isFinite(raw) || raw === 0) {
      setErr('Enter a non-zero amount.');
      return;
    }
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
      router.refresh();
    });
  }

  return (
    <div className={'txn' + (paid ? ' paid' : '')}>
      <div className="txn-main" onClick={() => setOpen((v) => !v)}>
        <div className="txn-info">
          <div className={'txn-desc' + (txn.description ? '' : ' none')}>
            {txn.description || 'No description'}
          </div>
          <div className="txn-meta">
            <span>{formatDate(txn.txn_date)}</span>
            <span className={'pill ' + (paid ? 'pill-paid' : 'pill-pending')}>
              {paid ? 'Paid' : 'Pending'}
            </span>
            {txn.note ? <span title={txn.note}>📝</span> : null}
          </div>
        </div>
        <div className={'txn-amt ' + (neg ? 'amt-neg' : 'amt-pos')}>
          {formatMoney(txn.amount)}
        </div>
      </div>

      {open && !editing ? (
        <div className="txn-actions">
          <button className="btn btn-ghost btn-sm" onClick={toggleStatus} disabled={pending}>
            {paid ? '↩ Mark pending' : '✓ Mark paid'}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)} disabled={pending}>
            ✎ Edit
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
              🗑 Delete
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
