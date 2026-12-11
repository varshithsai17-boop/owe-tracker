'use client';

import { useState } from 'react';
import SettleSheet from './SettleSheet';

export default function SettleButton({ balances, className = 'hero-btn', label = 'Settle up' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open ? <SettleSheet balances={balances} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
