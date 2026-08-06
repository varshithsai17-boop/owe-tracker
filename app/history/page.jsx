import { getAllTransactions, getPeople } from '@/app/lib/db';
import HistoryView from '@/app/components/HistoryView';
import BottomNav from '@/app/components/BottomNav';
import LockButton from '@/app/components/LockButton';

export const dynamic = 'force-dynamic';

export default async function HistoryPage() {
  const [txns, people] = await Promise.all([getAllTransactions(), getPeople()]);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">History</h1>
          <p className="page-sub">Every owe, all in one place</p>
        </div>
        <LockButton />
      </div>

      <HistoryView txns={txns} />

      <BottomNav active="history" people={people} />
    </main>
  );
}
