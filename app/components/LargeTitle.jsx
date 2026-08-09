'use client';

import { useEffect, useState } from 'react';

/**
 * iOS-style large title that collapses into a compact nav bar on scroll.
 * `left` and `right` are optional nodes (back button / bar actions).
 */
export default function LargeTitle({ title, subtitle, left, right }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <div className={'lt-bar' + (scrolled ? ' scrolled' : '')}>
        <div className="lt-bar-left">{left}</div>
        <div className="lt-bar-title">{title}</div>
        <div className="lt-bar-actions">{right}</div>
      </div>
      <div className="lt-head">
        <h1 className="lt-title">{title}</h1>
        {subtitle ? <div className="lt-sub">{subtitle}</div> : null}
      </div>
    </>
  );
}
