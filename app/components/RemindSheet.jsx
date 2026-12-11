'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatMoney, formatDateShort } from '@/app/lib/format';
import CopyButton from './CopyButton';

/**
 * Builds a friendly "you owe me" message with the items and a pay link,
 * then hands it to WhatsApp (or the phone's share sheet). Nothing is sent
 * automatically: you pick the chat and press send yourself.
 */
export default function RemindSheet({ personName, items, balance, userId, upiId, displayName, onClose }) {
  const amount = Math.round(Number(balance) * 100) / 100;

  const initial = useMemo(() => {
    const first = personName.split(' ')[0];
    const owes = items.filter((t) => Number(t.amount) > 0);
    const shown = owes.slice(0, 10);
    const lines = shown.map(
      (t) => `• ${t.description || 'Owe'}: ${formatMoney(t.amount)} (${formatDateShort(t.txn_date)})`
    );
    if (owes.length > shown.length) lines.push(`• …and ${owes.length - shown.length} more`);
    const credits = items.filter((t) => Number(t.amount) < 0);
    if (credits.length) {
      const c = credits.reduce((s, t) => s + Number(t.amount), 0);
      lines.push(`• Already paid back / adjusted: ${formatMoney(c)}`);
    }
    let pay = '';
    if (upiId && typeof window !== 'undefined') {
      const link = `${window.location.origin}/pay?u=${userId}&am=${amount.toFixed(2)}&tn=${encodeURIComponent('Owes')}`;
      pay = `\n\nPay here: ${link}\n(or UPI: ${upiId})`;
    }
    return `Hey ${first}! Quick reminder, you owe me ${formatMoney(amount)}:\n${lines.join('\n')}${pay}\n\nThanks!${
      displayName ? `\n– ${displayName}` : ''
    }`;
  }, [personName, items, amount, userId, upiId, displayName]);

  const [text, setText] = useState(initial);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        /* cancelled: fall through to nothing */
        return;
      }
    }
    whatsapp();
  }
  function whatsapp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <h2 className="sheet-title">Remind {personName}</h2>

        {!upiId ? (
          <div className="form-error" style={{ color: 'var(--warn)', background: 'rgba(255,159,10,0.12)' }}>
            Add your UPI ID in <Link href="/settings" style={{ textDecoration: 'underline' }}>Settings</Link> to
            include a one-tap pay link.
          </div>
        ) : null}

        <div className="field">
          <label>Message (you can edit it)</label>
          <textarea className="input remind-text" value={text} onChange={(e) => setText(e.target.value)} />
        </div>

        <button className="btn btn-primary" onClick={whatsapp}>
          Send on WhatsApp
        </button>
        <div className="btn-row" style={{ marginTop: 10 }}>
          <button className="btn btn-ghost" onClick={share}>
            Share…
          </button>
          <CopyButton text={text} label="Copy" className="btn btn-ghost" />
        </div>
        <p className="settle-hint" style={{ marginTop: 12 }}>
          WhatsApp opens with this message ready. You choose {personName}’s chat and press send.
        </p>
        <button className="btn btn-ghost" style={{ marginTop: 4 }} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
