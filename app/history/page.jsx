import { getAllTransactions, getPeople } from '@/app/lib/db';
import HistoryView from '@/app/components/HistoryView';
import BottomNav from '@/app/components/BottomNav';
import LockButton from '@/app/components/LockButton';
import LargeTitle from '@/app/components/LargeTitle';

export const dynamic = 'force-dynamic';

export default async function HistoryPage() {
  const [txns, people] = await Promise.all([getAllTransactions(), getPeople()]);

  return (
    <main>
      <LargeTitle title="History" subtitle="Every owe, all in one place" right={<LockButton />} />

      <HistoryView txns={txns} />

      <BottomNav active="history" people={people} />
    </main>
  );
}
