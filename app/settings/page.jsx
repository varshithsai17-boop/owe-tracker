import Link from 'next/link';
import { getCurrentUser } from '@/app/lib/db';
import SignOutButton from '@/app/components/SignOutButton';
import LargeTitle from '@/app/components/LargeTitle';
import { IconChevronLeft } from '@/app/components/Icons';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const user = await getCurrentUser();

  return (
    <main>
      <LargeTitle
        title="Settings"
        left={
          <Link href="/" className="lt-back">
            <IconChevronLeft size={22} />
            Owes
          </Link>
        }
      />

      <div className="section-head">
        <span className="section-title">Account</span>
      </div>
      <div className="people">
        <div className="person-card" style={{ cursor: 'default' }}>
          <div className="person-main">
            <div className="person-cap" style={{ marginTop: 0 }}>Signed in as</div>
            <div className="person-name">{user?.email || '—'}</div>
          </div>
        </div>
      </div>

      <div className="page" style={{ marginTop: 22 }}>
        <SignOutButton />
        <p className="lt-sub" style={{ marginTop: 22, lineHeight: 1.5 }}>
          Your owes are private to this account. Only you can see and edit them.
        </p>
      </div>
    </main>
  );
}
