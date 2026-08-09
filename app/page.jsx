import Link from 'next/link';
import { getDashboard, getPeople } from '@/app/lib/db';
import { formatMoney } from '@/app/lib/format';
import PeopleList from '@/app/components/PeopleList';
import BottomNav from '@/app/components/BottomNav';
import LockButton from '@/app/components/LockButton';
import LargeTitle from '@/app/components/LargeTitle';
import { IconSettings } from '@/app/components/Icons';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [{ overall, count, rows }, people] = await Promise.all([getDashboard(), getPeople()]);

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
          </div>
        </section>
      </div>

      <PeopleList rows={rows} overall={overall} />

      <BottomNav active="home" people={people} />
    </main>
  );
}
