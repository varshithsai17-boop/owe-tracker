import Link from 'next/link';
import { getDashboard, getPeople } from '@/app/lib/db';
import { formatMoney } from '@/app/lib/format';
import PeopleList from '@/app/components/PeopleList';
import BottomNav from '@/app/components/BottomNav';
import LockButton from '@/app/components/LockButton';
import { IconSettings } from '@/app/components/Icons';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [{ overall, count, rows, topOwed }, people] = await Promise.all([
    getDashboard(),
    getPeople(),
  ]);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Owes Tracker</h1>
          <p className="page-sub">Money people owe you</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/settings" className="icon-btn" aria-label="Settings" title="Settings">
            <IconSettings size={19} />
          </Link>
          <LockButton />
        </div>
      </div>

      <section className="hero">
        <p className="hero-label">Total owed to you</p>
        <p className="hero-amount">{formatMoney(overall)}</p>
        <div className="hero-meta">
          <span>
            {count} {count === 1 ? 'person owes' : 'people owe'} you
          </span>
        </div>
      </section>

      <PeopleList rows={rows} overall={overall} />

      <BottomNav active="home" people={people} />
    </main>
  );
}
