import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPerson, getPeople } from '@/app/lib/db';
import { formatMoney } from '@/app/lib/format';
import { avatarColor, initials } from '@/app/lib/ui';
import PersonTxns from '@/app/components/PersonTxns';
import BottomNav from '@/app/components/BottomNav';

export const dynamic = 'force-dynamic';

export default async function PersonPage({ params }) {
  const { id } = await params;
  const [data, people] = await Promise.all([getPerson(id), getPeople()]);
  if (!data) notFound();

  const { person, txns, current, total, pendingCount } = data;
  const settledCount = txns.length - pendingCount;

  return (
    <main className="page">
      <Link href="/" className="back-link">
        ‹ All people
      </Link>

      <div className="page-head" style={{ marginTop: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className="avatar" style={{ background: avatarColor(person.name), width: 52, height: 52, fontSize: 20 }}>
            {initials(person.name)}
          </div>
          <div>
            <h1 className="page-title" style={{ fontSize: 24 }}>
              {person.name}
            </h1>
            <p className="page-sub">
              {pendingCount} pending · {settledCount} settled
            </p>
          </div>
        </div>
      </div>

      <section className="hero">
        <p className="hero-label">Currently owes you</p>
        <p className="hero-amount">{formatMoney(current)}</p>
        <div className="hero-meta">
          <span>Lifetime total: {formatMoney(total)}</span>
        </div>
      </section>

      <PersonTxns personId={person.id} personName={person.name} txns={txns} people={people} />

      <BottomNav active="home" people={people} />
    </main>
  );
}
