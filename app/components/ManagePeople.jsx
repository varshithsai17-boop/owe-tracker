'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setPersonArchived } from '@/app/lib/actions';
import { avatarColor, initials } from '@/app/lib/ui';

export default function ManagePeople({ people }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  if (!people.length) {
    return (
      <p className="lt-sub" style={{ padding: '0 16px' }}>
        No people yet. They’ll appear here once you add owes.
      </p>
    );
  }

  function toggle(p) {
    start(async () => {
      await setPersonArchived(p.id, !p.archived);
      router.refresh();
    });
  }

  return (
    <div className="people">
      {people.map((p) => (
        <div className="person-card" key={p.id} style={{ cursor: 'default' }}>
          <div className="avatar" style={{ background: avatarColor(p.name), opacity: p.archived ? 0.5 : 1 }}>
            {initials(p.name)}
          </div>
          <div className="person-main">
            <div className="person-name" style={{ opacity: p.archived ? 0.5 : 1 }}>
              {p.name}
            </div>
            {p.archived ? <div className="person-cap" style={{ marginTop: 2 }}>Hidden from Add</div> : null}
          </div>
          <button
            className="btn btn-ghost btn-sm"
            style={{ width: 'auto', padding: '8px 16px' }}
            disabled={pending}
            onClick={() => toggle(p)}
          >
            {p.archived ? 'Show' : 'Hide'}
          </button>
        </div>
      ))}
    </div>
  );
}
