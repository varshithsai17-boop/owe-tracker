'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { IconLock } from './Icons';

export default function LockButton() {
  const router = useRouter();
  const [pending, start] = useTransition();

  function lock() {
    start(async () => {
      await fetch('/api/lock', { method: 'POST' });
      router.replace('/unlock');
      router.refresh();
    });
  }

  return (
    <button className="icon-btn" onClick={lock} disabled={pending} aria-label="Lock app" title="Lock">
      {pending ? <span className="spin" style={{ borderTopColor: '#f4f4f8' }} /> : <IconLock size={18} />}
    </button>
  );
}
