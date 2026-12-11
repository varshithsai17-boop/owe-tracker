import Link from 'next/link';
import { getCurrentUser, getManagePeople, getProfile } from '@/app/lib/db';
import ProfileForm from '@/app/components/ProfileForm';
import SignOutButton from '@/app/components/SignOutButton';
import ManagePeople from '@/app/components/ManagePeople';
import LargeTitle from '@/app/components/LargeTitle';
import { IconChevronLeft } from '@/app/components/Icons';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const [user, people, profile] = await Promise.all([getCurrentUser(), getManagePeople(), getProfile()]);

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

      <div className="section-head">
        <span className="section-title">Reminders &amp; payments</span>
      </div>
      <div className="page">
        <ProfileForm upiId={profile.upi_id} displayName={profile.display_name} />
      </div>

      <div className="section-head">
        <span className="section-title">People</span>
      </div>
      <ManagePeople people={people} />
      <p className="lt-sub" style={{ margin: '8px 16px 0', lineHeight: 1.4 }}>
        Hidden people won’t show as quick picks when adding an owe. Their owes are kept.
      </p>

      <div className="page" style={{ marginTop: 26 }}>
        <SignOutButton />
        <p className="lt-sub" style={{ marginTop: 22, lineHeight: 1.5 }}>
          Your owes are private to this account. Only you can see and edit them.
        </p>
      </div>
    </main>
  );
}
