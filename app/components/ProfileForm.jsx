'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveProfile } from '@/app/lib/actions';
import { useToast } from './Toast';

export default function ProfileForm({ upiId = '', displayName = '' }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [upi, setUpi] = useState(upiId);
  const [name, setName] = useState(displayName);
  const [error, setError] = useState('');

  function save() {
    setError('');
    start(async () => {
      const res = await saveProfile({ upiId: upi, displayName: name });
      if (res?.error) {
        setError(res.error);
        return;
      }
      router.refresh();
      toast.show('Saved');
    });
  }

  return (
    <div>
      {error ? <div className="form-error">{error}</div> : null}
      <div className="field">
        <label>Your UPI ID</label>
        <input
          className="input"
          placeholder="e.g. varshith@okaxis"
          autoCapitalize="none"
          autoCorrect="off"
          value={upi}
          onChange={(e) => setUpi(e.target.value)}
        />
      </div>
      <div className="field">
        <label>Name on reminders</label>
        <input
          className="input"
          placeholder="e.g. Varshith"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <button className="btn btn-primary" onClick={save} disabled={pending}>
        {pending ? <span className="spin" /> : 'Save'}
      </button>
      <p className="lt-sub" style={{ marginTop: 12, lineHeight: 1.45 }}>
        Reminders include a pay link for the exact amount. It opens a page with a “Pay with a UPI app” button and a QR
        code for this UPI ID.
      </p>
    </div>
  );
}
