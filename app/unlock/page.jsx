'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { IconBackspace } from '@/app/components/Icons';

function Unlock() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/';

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const PIN_LENGTH = 6;

  function press(d) {
    if (busy || pin.length >= PIN_LENGTH) return;
    setError('');
    const next = pin + d;
    setPin(next);
    if (next.length === PIN_LENGTH) submit(next); // auto-submit on last digit
  }
  function backspace() {
    setError('');
    setPin((p) => p.slice(0, -1));
  }

  async function submit(pinValue = pin) {
    if (!pinValue || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinValue }),
      });
      if (res.ok) {
        router.replace(next);
        router.refresh();
        return;
      }
      const body = await res.json().catch(() => ({}));
      setError(body.error || 'Incorrect PIN.');
      setPin('');
    } catch {
      setError('Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="unlock-wrap">
      <div className="unlock-logo">₹</div>
      <div style={{ textAlign: 'center' }}>
        <h1 className="unlock-title">Owes Tracker</h1>
        <p className="unlock-sub">Enter your PIN to unlock</p>
      </div>

      <div className="pin-dots">
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <div
            key={i}
            className={'pin-dot' + (i < pin.length ? ' filled' : '') + (error ? ' err' : '')}
          />
        ))}
      </div>

      <div className="unlock-err">{error}</div>

      <div className="keypad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button key={n} className="key" onClick={() => press(String(n))}>
            {n}
          </button>
        ))}
        <button className="key blank" aria-hidden />
        <button className="key" onClick={() => press('0')}>
          0
        </button>
        <button className="key" onClick={backspace} aria-label="Delete">
          <IconBackspace size={26} stroke={1.8} />
        </button>
      </div>

      <button
        className="btn btn-primary"
        style={{ maxWidth: 260, marginTop: 8 }}
        onClick={submit}
        disabled={busy || !pin}
      >
        {busy ? <span className="spin" /> : 'Unlock'}
      </button>
    </div>
  );
}

export default function UnlockPage() {
  return (
    <Suspense fallback={<div className="unlock-wrap"><div className="unlock-logo">₹</div></div>}>
      <Unlock />
    </Suspense>
  );
}
