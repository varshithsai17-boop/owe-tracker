import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPerson, getPeople, getProfile, getCurrentUser } from '@/app/lib/db';
import { formatMoney } from '@/app/lib/format';
import PersonTxns from '@/app/components/PersonTxns';
import BottomNav from '@/app/components/BottomNav';
import LargeTitle from '@/app/components/LargeTitle';
import { IconChevronLeft } from '@/app/components/Icons';

export const dynamic = 'force-dynamic';

export default async function PersonPage({ params }) {
  const { id } = await params;
  const [data, people, profile, user] = await Promise.all([
    getPerson(id),
    getPeople(),
    getProfile(),
    getCurrentUser(),
  ]);
  if (!data) notFound();

  const { person, txns, current, total, pendingCount, settlements } = data;
  const owes = txns.filter((t) => (t.kind || "owe") === "owe");
  const settledCount = owes.length - pendingCount;
  const youOwe = current < 0;
  const settledUp = Math.round(current * 100) === 0;

  return (
    <main>
      <LargeTitle
        title={person.name}
        subtitle={`${pendingCount} pending · ${settledCount} settled`}
        left={
          <Link href="/" className="lt-back">
            <IconChevronLeft size={22} />
            Owes
          </Link>
        }
      />

      <div className="page">
        <section className="hero">
          <p className="hero-label">
            {settledUp ? "All settled up" : youOwe ? `You owe ${person.name}` : "Currently owes you"}
          </p>
          <p className="hero-amount">{formatMoney(Math.abs(current))}</p>
          <div className="hero-meta">
            <span>Lifetime total: {formatMoney(total)}</span>
          </div>
        </section>
      </div>

      <PersonTxns
        personId={person.id}
        personName={person.name}
        txns={txns}
        people={people}
        current={current}
        settlements={settlements}
        remind={{ userId: user?.id, upiId: profile.upi_id, displayName: profile.display_name }}
      />

      <BottomNav active="home" people={people} />
    </main>
  );
}
