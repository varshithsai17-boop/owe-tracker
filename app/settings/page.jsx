import Link from 'next/link';
import { hasCustomPin } from '@/app/lib/db';
import ChangePinForm from '@/app/components/ChangePinForm';
import LockButton from '@/app/components/LockButton';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const custom = await hasCustomPin();

  return (
    <main className="page">
      <Link href="/" className="back-link">
        ‹ Back
      </Link>

      <div className="page-head" style={{ marginTop: 6 }}>
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-sub">Manage your app PIN</p>
        </div>
        <LockButton />
      </div>

      <div className="section-head">
        <span className="section-title">Change PIN</span>
      </div>

      <ChangePinForm hasCustomPin={custom} />

      <p className="page-sub" style={{ marginTop: 22, lineHeight: 1.5 }}>
        Your PIN unlocks this app on any device. It’s stored only as a one-way
        hash in your own database — never in plain text.
      </p>
    </main>
  );
}
