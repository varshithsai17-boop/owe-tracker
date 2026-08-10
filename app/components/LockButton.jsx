'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient } from '@/app/lib/supabase/client';
import { IconLogout } from './Icons';

export default function LockButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    if (pending) return;
    setPending(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  return (
    <button className="bar-btn" onClick={signOut} disabled={pending} aria-label="Sign out" title="Sign out">
      {pending ? <span className="spin" style={{ borderTopColor: '#fff' }} /> : <IconLogout size={18} />}
    </button>
  );
}
