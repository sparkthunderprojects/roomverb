export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import Link from 'next/link';
import { Shell } from '@/components/shell';
import { WantedCard } from '@/components/wanted-card';
import { btn, btnQuiet, card, field } from '@/components/ui';
import { liveWanted } from '@/lib/data';
import { one, type Params } from '@/lib/search';
import { titleCase } from '@/lib/rooms';

export const metadata: Metadata = { title: 'People looking for a room', description: 'Room wanted adverts from people looking for a house share or flat share.', alternates: { canonical: '/wanted' } };

export default async function WantedPage({ searchParams }: { searchParams: Params }) {
  const town = one(searchParams, 'town').slice(0, 60).replace(/[{}",\\]/g, '');
  const rent = Number(one(searchParams, 'rent'));
  const all = await liveWanted();
  const ads = (all || []).filter((a) => (!town || a.towns.includes(titleCase(town))) && (!(rent > 0) || a.budget_pcm >= rent)).slice(0, 60);
  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-[#001f52]">People looking for a room</h1>
        <Link href="/post/wanted" className={btn}>Post a room wanted ad</Link>
      </div>
      <form method="get" className="my-5 flex flex-col gap-2 sm:flex-row">
        <input name="town" defaultValue={town} placeholder="Town, e.g. Bristol" aria-label="Town" className={`${field} sm:max-w-xs`} />
        <input name="rent" type="number" min={0} defaultValue={rent || ''} placeholder="Your room's rent (pcm)" aria-label="Your room's rent per month" className={`${field} sm:max-w-xs`} />
        <button className={btnQuiet}>Filter</button>
      </form>
      {!all ? <p className={`${card} p-8 text-center`}>This list is unavailable at the moment.</p>
        : ads.length ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{ads.map((a) => <WantedCard key={a.id} ad={a} />)}</div>
        : <p className={`${card} p-10 text-center text-slate-600`}>No room wanted ads match yet.</p>}
    </Shell>
  );
}
