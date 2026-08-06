'use client';

import { useState } from 'react';
import Link from 'next/link';
import AddOweSheet from './AddOweSheet';

export default function BottomNav({ active, people }) {
  const [showAdd, setShowAdd] = useState(false);

  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <Link href="/" className={'nav-item' + (active === 'home' ? ' active' : '')}>
            <span className="ni-ico">🏠</span>
            Home
          </Link>

          <div className="nav-add">
            <button className="fab" onClick={() => setShowAdd(true)} aria-label="Add owe">
              +
            </button>
            <div className="nav-add-label">Add Owe</div>
          </div>

          <Link
            href="/history"
            className={'nav-item' + (active === 'history' ? ' active' : '')}
          >
            <span className="ni-ico">🧾</span>
            History
          </Link>
        </div>
      </nav>

      {showAdd ? (
        <AddOweSheet people={people} onClose={() => setShowAdd(false)} />
      ) : null}
    </>
  );
}
