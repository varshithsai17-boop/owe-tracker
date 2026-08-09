import Link from 'next/link';
import { hasCustomPin } from '@/app/lib/db';
import ChangePinForm from '@/app/components/ChangePinForm';
import LockButton from '@/app/components/LockButton';
import LargeTitle from '@/app/components/LargeTitle';
import { IconChevronLeft } from '@/app/components/Icons';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const custom = await hasCustomPin();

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
        right={<LockButton />}
      />

      <div className="section-head">
        <span className="section-title">Change PIN</span>
      </div>

      <div className="page">
        <ChangePinForm hasCustomPin={custom} />
        <p className="lt-sub" style={{ marginTop: 22, lineHeight: 1.5 }}>
          Your PIN unlocks this app on any device. It’s stored only as a one-way
          hash in your own database — never in plain text.
        </p>
      </div>
    </main>
  );
}
