import Link from 'next/link';
import { getUnsure, getPeople, getDashboard } from '@/app/lib/db';
import UnsureList from '@/app/components/UnsureList';
import BottomNav from '@/app/components/BottomNav';
import LargeTitle from '@/app/components/LargeTitle';
import { IconChevronLeft } from '@/app/components/Icons';

export const dynamic = 'force-dynamic';

export default async function UnsurePage() {
  const [items, people, { rows }] = await Promise.all([getUnsure(), getPeople(), getDashboard()]);

  return (
    <main>
      <LargeTitle
        title="Unsure"
        subtitle={
          items.length
            ? `${items.length} message${items.length === 1 ? '' : 's'} to sort out`
            : 'All clear'
        }
        left={
          <Link href="/" className="lt-back">
            <IconChevronLeft size={22} />
            Owes
          </Link>
        }
      />

      <UnsureList items={items} people={people} balances={rows} />

      <BottomNav active="unsure" people={people} />
    </main>
  );
}
