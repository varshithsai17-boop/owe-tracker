'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { settleUp, undoSettlement } from '@/app/lib/actions';
import { formatMoney, todayISO } from '@/app/lib/format';
import { useToast } from './Toast';

const METHODS = ['UPI', 'Cash', 'Bank transfer', 'Other'];
const round2 = (n) => Math.round(Number(n) * 100) / 100;

/**
 * Splitwise-style settle up.
 * balances: [{ id, name, owed }] — owed > 0 means they owe you, < 0 means you owe them.
 * initialPersonId: preselect a person (person page); omit to show a picker (dashboard).
 */
export default function SettleSheet({ balances, initialPersonId = null, onClose }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();

  const open = useMemo(
    () => balances.filter((b) => Math.round(Number(b.owed) * 100) !== 0),
    [balances]
  );

  const [personId, setPersonId] = useState(initialPersonId);
  const person = open.find((b) => b.id === personId) || null;
  const balance = person ? round2(person.owed) : 0;
  const full = Math.abs(balance);

  const [amount, setAmount] = useState(person ? String(full) : '');
  const [method, setMethod] = useState('UPI');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  function pick(id) {
    setPersonId(id);
    const b = open.find((x) => x.id === id);
    setAmount(b ? String(Math.abs(round2(b.owed))) : '');
    setError('');
  }

  const value = round2(parseFloat(amount) || 0);
  const isFull = person && value > 0 && Math.abs(value - full) < 0.005;
  const theyPay = balance > 0;

  function submit() {
    setError('');
    if (!person) return setError('Choose who you’re settling with.');
    if (!(value > 0)) return setError('Enter an amount.');
    if (value > full + 0.005) return setError(`That’s more than the balance (${formatMoney(full)}).`);

    start(async () => {
      const res = await settleUp({ personId: person.id, amount: value, method, note, date });
      if (res?.error) {
        setError(res.error);
        return;
      }
      router.refresh();
      onClose();
      const msg = theyPay
        ? `${person.name} paid you ${formatMoney(value)}${isFull ? ' · settled' : ''}`
        : `You paid ${person.name} ${formatMoney(value)}${isFull ? ' · settled' : ''}`;
      toast.show(msg, {
        undo: async () => {
          await undoSettlement(res.id);
          router.refresh();
        },
      });
    });
  }

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <h2 className="sheet-title">Settle up</h2>

        {error ? <div className="form-error">{error}</div> : null}

        {!initialPersonId ? (
          <div className="field">
            <label>With</label>
            {open.length ? (
              <div className="quick-people" style={{ marginTop: 0 }}>
                {open.map((b) => (
                  <button
                    type="button"
                    key={b.id}
                    className={'chip' + (b.id === personId ? ' active' : '')}
                    onClick={() => pick(b.id)}
                  >
                    {b.name} · {formatMoney(Math.abs(b.owed))}
                  </button>
                ))}
              </div>
            ) : (
              <p className="lt-sub">Everyone’s settled. Nothing to settle up.</p>
            )}
          </div>
        ) : null}

        {person ? (
          <>
            <div className={'settle-balance ' + (theyPay ? 'in' : 'out')}>
              {theyPay ? (
                <>
                  <span>{person.name} owes you</span>
                  <strong>{formatMoney(full)}</strong>
                </>
              ) : (
                <>
                  <span>You owe {person.name}</span>
                  <strong>{formatMoney(full)}</strong>
                </>
              )}
            </div>

            <div className="field">
              <label>{theyPay ? `Amount ${person.name} paid` : `Amount you paid ${person.name}`}</label>
              <input
                className="input settle-amount"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
              />
              <div className="quick-people">
                <button type="button" className={'chip' + (isFull ? ' active' : '')} onClick={() => setAmount(String(full))}>
                  Full {formatMoney(full)}
                </button>
                <button type="button" className="chip" onClick={() => setAmount(String(round2(full / 2)))}>
                  Half
                </button>
              </div>
            </div>

            <div className="field">
              <label>Paid by</label>
              <div className="quick-people" style={{ marginTop: 0 }}>
                {METHODS.map((m) => (
                  <button
                    type="button"
                    key={m}
                    className={'chip' + (method === m ? ' active' : '')}
                    onClick={() => setMethod(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label>Date</label>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>

            <div className="field">
              <label>Note (optional)</label>
              <input
                className="input"
                placeholder="e.g. GPay ref, part of Diljit"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <p className="settle-hint">
              {isFull
                ? `Clears all of ${person.name}’s pending owes.`
                : value > 0
                ? `Partial: ${person.name}’s balance drops to ${formatMoney(full - value)}. History stays.`
                : ''}
            </p>

            <button className="btn btn-primary" disabled={pending} onClick={submit}>
              {pending ? <span className="spin" /> : isFull ? `Settle in full · ${formatMoney(full)}` : `Record ${formatMoney(value || 0)}`}
            </button>
          </>
        ) : null}

        <button className="btn btn-ghost" style={{ marginTop: 10 }} disabled={pending} onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}
