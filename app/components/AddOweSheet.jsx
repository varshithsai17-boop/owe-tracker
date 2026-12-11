'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { addOwe, deleteTransaction, setPersonArchived } from '@/app/lib/actions';
import { todayISO } from '@/app/lib/format';
import { useToast } from './Toast';

export default function AddOweSheet({
  people,
  initialPersonId = null,
  initialDescription = '',
  onAdded,
  onClose,
  onSwitchToSplit,
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const preset = initialPersonId
    ? people.find((p) => p.id === initialPersonId)
    : null;

  const [personName, setPersonName] = useState(preset ? preset.name : '');
  const [amount, setAmount] = useState('');
  const [neg, setNeg] = useState(false);
  const [description, setDescription] = useState(initialDescription);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [showNote, setShowNote] = useState(false);
  const [editChips, setEditChips] = useState(false);
  const [error, setError] = useState('');

  const amountRef = useRef(null);

  useEffect(() => {
    // Focus the most useful field first.
    const t = setTimeout(() => {
      if (initialPersonId) amountRef.current?.focus();
    }, 250);
    return () => clearTimeout(t);
  }, [initialPersonId]);

  // ---- drag-to-dismiss ----
  const sheetRef = useRef(null);
  const drag = useRef({ active: false, y0: 0, dy: 0, lastY: 0, lastT: 0, v: 0 });
  const [dragging, setDragging] = useState(false);

  function onDragDown(e) {
    const el = sheetRef.current;
    if (!el) return;
    drag.current = { active: true, y0: e.clientY, dy: 0, lastY: e.clientY, lastT: performance.now(), v: 0 };
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  }
  function onDragMove(e) {
    const d = drag.current;
    if (!d.active) return;
    let dy = e.clientY - d.y0;
    if (dy < 0) dy = dy * 0.2; // rubber-band upward
    d.dy = dy;
    const now = performance.now();
    const dt = Math.max(1, now - d.lastT);
    d.v = ((e.clientY - d.lastY) / dt) * 1000;
    d.lastY = e.clientY;
    d.lastT = now;
    const el = sheetRef.current;
    if (el) el.style.transform = `translateY(${Math.max(0, dy)}px)`;
  }
  function onDragUp() {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    setDragging(false);
    const el = sheetRef.current;
    if (!el) return;
    el.classList.add('snap');
    if (d.dy > 120 || d.v > 650) {
      el.style.transform = 'translateY(100%)';
      setTimeout(() => onClose(), 320);
    } else {
      el.style.transform = 'translateY(0)';
      setTimeout(() => {
        el.classList.remove('snap');
        el.style.transform = '';
      }, 440);
    }
  }

  // Recent/known people as quick chips (cap to keep it tidy).
  const chips = people.slice(0, 8);

  function submit() {
    setError('');
    const raw = parseFloat(amount);
    if (!Number.isFinite(raw) || raw === 0) {
      setError('Enter a non-zero amount.');
      return;
    }
    if (!personName.trim()) {
      setError('Choose or type a person.');
      return;
    }
    const signed = neg ? -Math.abs(raw) : Math.abs(raw);
    const matched = people.find(
      (p) => p.name.toLowerCase() === personName.trim().toLowerCase()
    );

    startTransition(async () => {
      const res = await addOwe({
        personId: matched ? matched.id : null,
        personName: personName.trim(),
        amount: signed,
        description,
        date,
        note,
      });
      if (res?.error) {
        setError(res.error);
        return;
      }
      router.refresh();
      if (onAdded) onAdded(res);
      onClose();
      const label = description.trim();
      const newId = res.id;
      toast.show(label ? `${label} added` : 'Owe added', {
        undo: newId
          ? async () => {
              await deleteTransaction(newId);
              router.refresh();
            }
          : undefined,
      });
    });
  }

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div
        ref={sheetRef}
        className={'sheet' + (dragging ? ' dragging' : '')}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="sheet-grip-zone"
          onPointerDown={onDragDown}
          onPointerMove={onDragMove}
          onPointerUp={onDragUp}
          onPointerCancel={onDragUp}
        >
          <div className="sheet-grip" />
        </div>
        {onSwitchToSplit ? (
          <div className="filters" style={{ margin: '0 0 16px' }}>
            <button className="filter-tab active">One person</button>
            <button className="filter-tab" onClick={onSwitchToSplit}>
              Split a bill
            </button>
          </div>
        ) : null}
        <h2 className="sheet-title">Add an owe</h2>

        {error ? <div className="form-error">{error}</div> : null}

        <div className="field">
          <label htmlFor="person">Person</label>
          <input
            id="person"
            className="input"
            list="people-list"
            placeholder="Who owes you?"
            value={personName}
            autoComplete="off"
            autoCapitalize="words"
            onChange={(e) => setPersonName(e.target.value)}
          />
          <datalist id="people-list">
            {people.map((p) => (
              <option key={p.id} value={p.name} />
            ))}
          </datalist>
          {chips.length ? (
            <>
              <div className="quick-head">
                <span className="quick-label">Quick pick</span>
                <button
                  type="button"
                  className="quick-edit"
                  onClick={() => setEditChips((v) => !v)}
                >
                  {editChips ? 'Done' : 'Edit'}
                </button>
              </div>
              <div className="quick-people">
                {chips.map((p) => {
                  const active =
                    !editChips && personName.trim().toLowerCase() === p.name.toLowerCase();
                  return (
                    <button
                      type="button"
                      key={p.id}
                      className={'chip' + (editChips ? ' chip-remove' : '') + (active ? ' active' : '')}
                      disabled={pending}
                      onClick={() => {
                        if (editChips) {
                          startTransition(async () => {
                            await setPersonArchived(p.id, true);
                            router.refresh();
                          });
                        } else {
                          setPersonName(p.name);
                        }
                      }}
                    >
                      {editChips ? <span className="chip-x">×</span> : null}
                      {p.name}
                    </button>
                  );
                })}
              </div>
              {editChips ? (
                <p className="quick-hint">
                  Tap a name to hide it here. Unhide anytime in Settings → People.
                </p>
              ) : null}
            </>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="amount">Amount</label>
          <div className="amount-row">
            <button
              type="button"
              className={'sign-toggle' + (neg ? ' neg' : '')}
              onClick={() => setNeg((v) => !v)}
              aria-label="Toggle positive / negative"
              title="Toggle +/− (use − for adjustments)"
            >
              {neg ? '−' : '+'}
            </button>
            <input
              id="amount"
              ref={amountRef}
              className="input"
              inputMode="decimal"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="desc">What was it for?</label>
          <input
            id="desc"
            className="input"
            placeholder="e.g. Ticket, Cab, Dinner…"
            value={description}
            autoCapitalize="sentences"
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            className="input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        {showNote ? (
          <div className="field">
            <label htmlFor="note">Notes (optional)</label>
            <textarea
              id="note"
              className="input"
              placeholder="Anything else…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        ) : (
          <button
            type="button"
            className="chip"
            style={{ marginBottom: 16 }}
            onClick={() => setShowNote(true)}
          >
            + Add note
          </button>
        )}

        <button className="btn btn-primary" disabled={pending} onClick={submit}>
          {pending ? <span className="spin" /> : 'Save owe'}
        </button>
        <button
          className="btn btn-ghost"
          style={{ marginTop: 10 }}
          disabled={pending}
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
