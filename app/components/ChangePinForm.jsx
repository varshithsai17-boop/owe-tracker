'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { changePin } from '@/app/lib/actions';
import { IconCheck } from './Icons';

export default function ChangePinForm({ hasCustomPin }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  function submit() {
    setError('');
    setDone(false);
    if (!/^\d{4,12}$/.test(next)) {
      setError('New PIN must be 4–12 digits.');
      return;
    }
    if (next !== confirm) {
      setError('New PINs do not match.');
      return;
    }
    start(async () => {
      const res = await changePin(current, next, confirm);
      if (res?.error) {
        setError(res.error);
        return;
      }
      setCurrent('');
      setNext('');
      setConfirm('');
      setDone(true);
      router.refresh();
    });
  }

  const onlyDigits = (v) => v.replace(/[^0-9]/g, '');

  return (
    <div>
      {error ? <div className="form-error">{error}</div> : null}
      {done ? (
        <div
          className="form-error"
          style={{
            color: 'var(--accent)',
            background: 'rgba(52,211,153,0.12)',
            borderColor: 'rgba(52,211,153,0.4)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <IconCheck size={15} /> PIN updated. Use it next time you unlock.
          </span>
        </div>
      ) : null}

      <div className="field">
        <label>{hasCustomPin ? 'Current PIN' : 'Current PIN (your bootstrap APP_PIN)'}</label>
        <input
          className="input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={current}
          onChange={(e) => setCurrent(onlyDigits(e.target.value))}
          placeholder="••••"
        />
      </div>

      <div className="field">
        <label>New PIN (4–12 digits)</label>
        <input
          className="input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={next}
          onChange={(e) => setNext(onlyDigits(e.target.value))}
          placeholder="••••"
        />
      </div>

      <div className="field">
        <label>Confirm new PIN</label>
        <input
          className="input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={confirm}
          onChange={(e) => setConfirm(onlyDigits(e.target.value))}
          placeholder="••••"
        />
      </div>

      <button className="btn btn-primary" onClick={submit} disabled={pending}>
        {pending ? <span className="spin" /> : 'Update PIN'}
      </button>
    </div>
  );
}
