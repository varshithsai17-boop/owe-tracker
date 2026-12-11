import Link from 'next/link';
import { getDashboard, getPeople, getUnsureCount } from '@/app/lib/db';
import { formatMoney } from '@/app/lib/format';
import PeopleList from '@/app/components/PeopleList';
import SettleButton from '@/app/components/SettleButton';
import BottomNav from '@/app/components/BottomNav';
import LockButton from '@/app/components/LockButton';
import LargeTitle from '@/app/components/LargeTitle';
import { IconSettings, IconAlert, IconChevronRight } from '@/app/components/Icons';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [{ overall, count, rows }, people, unsureCount] = await Promise.all([
    getDashboard(),
    getPeople(),
    getUnsureCount(),
  ]);

  return (
    <main>
      <LargeTitle
        title="Owes Tracker"
        right={
          <>
            <Link href="/settings" className="bar-btn" aria-label="Settings">
              <IconSettings size={19} />
            </Link>
            <LockButton />
          </>
        }
      />

      <div className="page">
        <section className="hero">
          <p className="hero-label">Total owed to you</p>
          <p className="hero-amount">{formatMoney(overall)}</p>
          <div className="hero-meta">
            <span>
              {count} {count === 1 ? 'person owes' : 'people owe'} you
            </span>
            {rows.length ? <SettleButton balances={rows} /> : null}
          </div>
        </section>

        {unsureCount > 0 ? (
          <Link href="/unsure" className="unsure-banner">
            <span className="unsure-banner-ico">
              <IconAlert size={22} />
            </span>
            <span className="unsure-banner-main">
              <span className="unsure-banner-title">
                {unsureCount} unsure message{unsureCount === 1 ? '' : 's'}
              </span>
              <span className="unsure-banner-sub">From WhatsApp · tap to sort them out</span>
            </span>
            <span className="chev">
              <IconChevronRight size={18} />
            </span>
          </Link>
        ) : null}
      </div>

      <PeopleList rows={rows} overall={overall} />

      <BottomNav active="home" people={people} />
    </main>
  );
}
