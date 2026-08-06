'use client';

import { useState } from 'react';
import Link from 'next/link';
import AddOweSheet from './AddOweSheet';
import { IconHome, IconHistory, IconPlus } from './Icons';

export default function BottomNav({ active, people }) {
  const [showAdd, setShowAdd] = useState(false);

  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <Link href="/" className={'nav-item' + (active === 'home' ? ' active' : '')}>
            <span className="ni-ico"><IconHome size={22} /></span>
            Home
          </Link>

          <div className="nav-add">
            <button className="fab" onClick={() => setShowAdd(true)} aria-label="Add owe">
              <IconPlus size={28} stroke={2.4} />
            </button>
            <div className="nav-add-label">Add Owe</div>
          </div>

          <Link
            href="/history"
            className={'nav-item' + (active === 'history' ? ' active' : '')}
          >
            <span className="ni-ico"><IconHistory size={22} /></span>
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
