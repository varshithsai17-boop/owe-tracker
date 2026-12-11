'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { splitBill, deleteTransactions } from '@/app/lib/actions';
import { formatMoney, todayISO } from '@/app/lib/format';
import { useToast } from './Toast';

const r2 = (n) => Math.round(Number(n) * 100) / 100;

/**
 * Split a bill: total + who was there (+ you), equal or custom, and who paid.
 * Your own share is never added as an owe.
 */
export default function SplitSheet({ people, onClose, onSwitchToSingle }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();

  const [description, setDescription] = useState('');
  const [total, setTotal] = useState('');
  const [date, setDate] = useState(todayISO());
  const [names, setNames] = useState([]); // other people in the split
  const [newName, setNewName] = useState('');
  const [includeMe, setIncludeMe] = useState(true);
  const [mode, setMode] = useState('equal'); // 'equal' | 'custom'
  const [custom, setCustom] = useState({}); // name -> amount string, plus '__me'
  const [payer, setPayer] = useState('me');
  const [error, setError] = useState('');

  const t = r2(parseFloat(total) || 0);

  function toggle(name) {
    setNames((list) =>
      list.some((n) => n.toLowerCase() === name.toLowerCase())
        ? list.filter((n) => n.toLowerCase() !== name.toLowerCase())
        : [...list, name]
    );
    if (payer.toLowerCase() === name.toLowerCase()) setPayer('me');
  }
  function addNew() {
    const n = newName.trim();
    if (!n) return;
    if (!names.some((x) => x.toLowerCase() === n.toLowerCase())) setNames((l) => [...l, n]);
    setNewName('');
  }

  // Work out each share.
  const calc = useMemo(() => {
    const others = names;
    if (mode === 'equal') {
      const n = others.length + (includeMe ? 1 : 0);
      if (!n || !t) return { shares: others.map((name) => ({ name, amount: 0 })), mine: 0, left: t };
      const each = Math.floor((t * 100) / n) / 100;
      const shares = others.map((name) => ({ name, amount: each }));
      let mine = includeMe ? r2(t - each * others.length) : 0; // you absorb the rounding paise
      if (!includeMe && shares.length) shares[0].amount = r2(t - each * (others.length - 1));
      return { shares, mine, left: 0 };
    }
    const shares = others.map((name) => ({ name, amount: r2(parseFloat(custom[name]) || 0) }));
    const mine = includeMe ? r2(parseFloat(custom.__me) || 0) : 0;
    const left = r2(t - shares.reduce((a, s) => a + s.amount, 0) - mine);
    return { shares, mine, left };
  }, [names, includeMe, mode, custom, t]);

  const paidByMe = payer === 'me';
  const preview = paidByMe
    ? calc.shares.filter((s) => s.amount > 0).map((s) => `${s.name} owes you ${formatMoney(s.amount)}`)
    : calc.mine > 0
    ? [`You owe ${payer} ${formatMoney(calc.mine)}`]
    : [];

  function submit() {
    setError('');
    if (!(t > 0)) return setError('Enter the total bill.');
    if (!names.length) return setError('Pick at least one other person.');
    if (mode === 'custom' && Math.abs(calc.left) > 0.01)
      return setError(`Shares don’t add up: ${formatMoney(Math.abs(calc.left))} ${calc.left > 0 ? 'left to assign' : 'too much'}.`);
    if (!paidByMe && !includeMe) return setError('If someone else paid and you weren’t in it, you don’t owe anything.');

    start(async () => {
      const res = await splitBill({
        description,
        date,
        total: t,
        payer: paidByMe ? 'me' : payer,
        myShare: calc.mine,
        shares: calc.shares,
      });
      if (res?.error) {
        setError(res.error);
        return;
      }
      router.refresh();
      onClose();
      toast.show(
        `${description || 'Bill'} split · ${res.count} ${res.count === 1 ? 'owe' : 'owes'} added`,
        {
          undo: async () => {
            await deleteTransactions(res.ids);
            router.refresh();
          },
        }
      );
    });
  }

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        {onSwitchToSingle ? (
          <div className="filters" style={{ margin: '0 0 16px' }}>
            <button className="filter-tab" onClick={onSwitchToSingle}>
              One person
            </button>
            <button className="filter-tab active">Split a bill</button>
          </div>
        ) : null}
        <h2 className="sheet-title">Split a bill</h2>

        {error ? <div className="form-error">{error}</div> : null}

        <div className="field">
          <label>What was it?</label>
          <input
            className="input"
            placeholder="e.g. Dinner at Nandana Palace"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Total bill</label>
          <input
            className="input settle-amount"
            inputMode="decimal"
            placeholder="0"
            value={total}
            onChange={(e) => setTotal(e.target.value.replace(/[^0-9.]/g, ''))}
          />
        </div>

        <div className="field">
          <label>Who was there?</label>
          <div className="quick-people" style={{ marginTop: 0 }}>
            <button type="button" className={'chip' + (includeMe ? ' active' : '')} onClick={() => setIncludeMe((v) => !v)}>
              Me
            </button>
            {people.map((p) => (
              <button
                type="button"
                key={p.id}
                className={'chip' + (names.some((n) => n.toLowerCase() === p.name.toLowerCase()) ? ' active' : '')}
                onClick={() => toggle(p.name)}
              >
                {p.name}
              </button>
            ))}
            {names
              .filter((n) => !people.some((p) => p.name.toLowerCase() === n.toLowerCase()))
              .map((n) => (
                <button type="button" key={n} className="chip active" onClick={() => toggle(n)}>
                  {n}
                </button>
              ))}
          </div>
          <div className="amount-row" style={{ marginTop: 10 }}>
            <input
              className="input"
              placeholder="Add someone new"
              value={newName}
              autoCapitalize="words"
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addNew();
                }
              }}
            />
            <button type="button" className="sign-toggle" style={{ width: 64, fontSize: 15 }} onClick={addNew}>
              Add
            </button>
          </div>
        </div>

        <div className="field">
          <label>Split</label>
          <div className="filters" style={{ margin: 0 }}>
            <button type="button" className={'filter-tab' + (mode === 'equal' ? ' active' : '')} onClick={() => setMode('equal')}>
              Equally
            </button>
            <button type="button" className={'filter-tab' + (mode === 'custom' ? ' active' : '')} onClick={() => setMode('custom')}>
              Custom amounts
            </button>
          </div>
        </div>

        {mode === 'custom' && (names.length || includeMe) ? (
          <div className="split-custom">
            {includeMe ? (
              <div className="split-row">
                <span>Me</span>
                <input
                  className="input"
                  inputMode="decimal"
                  placeholder="0"
                  value={custom.__me || ''}
                  onChange={(e) => setCustom((c) => ({ ...c, __me: e.target.value.replace(/[^0-9.]/g, '') }))}
                />
              </div>
            ) : null}
            {names.map((n) => (
              <div className="split-row" key={n}>
                <span>{n}</span>
                <input
                  className="input"
                  inputMode="decimal"
                  placeholder="0"
                  value={custom[n] || ''}
                  onChange={(e) => setCustom((c) => ({ ...c, [n]: e.target.value.replace(/[^0-9.]/g, '') }))}
                />
              </div>
            ))}
            <p className="settle-hint">
              {Math.abs(calc.left) < 0.01
                ? 'Adds up to the total.'
                : `${formatMoney(Math.abs(calc.left))} ${calc.left > 0 ? 'left to assign' : 'over the total'}`}
            </p>
          </div>
        ) : null}

        {names.length ? (
          <div className="field">
            <label>Who paid?</label>
            <div className="quick-people" style={{ marginTop: 0 }}>
              <button type="button" className={'chip' + (paidByMe ? ' active' : '')} onClick={() => setPayer('me')}>
                Me
              </button>
              {names.map((n) => (
                <button
                  type="button"
                  key={n}
                  className={'chip' + (payer.toLowerCase() === n.toLowerCase() ? ' active' : '')}
                  onClick={() => setPayer(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="field">
          <label>Date</label>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        {preview.length && t > 0 ? (
          <div className="split-preview">
            {preview.map((line) => (
              <div key={line}>{line}</div>
            ))}
            {paidByMe && includeMe && calc.mine > 0 ? (
              <div className="split-mine">Your share {formatMoney(calc.mine)} isn’t added.</div>
            ) : null}
            {!paidByMe ? <div className="split-mine">The others owe {payer}, not you, so they aren’t added.</div> : null}
          </div>
        ) : null}

        <button className="btn btn-primary" disabled={pending} onClick={submit}>
          {pending ? <span className="spin" /> : 'Add split'}
        </button>
        <button className="btn btn-ghost" style={{ marginTop: 10 }} disabled={pending} onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}
