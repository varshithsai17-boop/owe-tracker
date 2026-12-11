import { getAllTransactions, getAllSettlements, getPeople } from '@/app/lib/db';
import HistoryScreen from '@/app/components/HistoryScreen';
import BottomNav from '@/app/components/BottomNav';
import LockButton from '@/app/components/LockButton';
import LargeTitle from '@/app/components/LargeTitle';

export const dynamic = 'force-dynamic';

export default async function HistoryPage() {
  const [txns, settlements, people] = await Promise.all([
    getAllTransactions(),
    getAllSettlements(),
    getPeople(),
  ]);

  return (
    <main>
      <LargeTitle title="History" subtitle="Every owe, all in one place" right={<LockButton />} />

      <HistoryScreen txns={txns} settlements={settlements} />

      <BottomNav active="history" people={people} />
    </main>
  );
}
