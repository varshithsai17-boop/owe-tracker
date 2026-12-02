'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Keeps the data fresh without a manual reload (iPhone home-screen apps have
 * no reload button or pull-to-refresh). Re-fetches the server data when the
 * app comes back into view, and every `intervalMs` while it's visible.
 * router.refresh() keeps client state (open sheets, typed text) intact.
 */
export default function AutoRefresh({ intervalMs = 60000 }) {
  const router = useRouter();

  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      const now = Date.now();
      if (now - last < 2000) return; // focus + visibilitychange often fire together
      last = now;
      router.refresh();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, intervalMs);

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      clearInterval(id);
    };
  }, [router, intervalMs]);

  return null;
}
