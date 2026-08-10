'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient } from '@/app/lib/supabase/client';

export default function SignOutButton() {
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
    <button className="btn btn-danger" onClick={signOut} disabled={pending}>
      {pending ? <span className="spin" style={{ borderTopColor: 'var(--danger)' }} /> : 'Sign out'}
    </button>
  );
}
