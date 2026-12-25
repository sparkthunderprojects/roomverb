export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { SearchForm } from '@/components/search-form';
import { Results } from '@/components/results';
import { one, searchRooms, type Params } from '@/lib/search';

export function generateMetadata({ searchParams }: { searchParams: Params }): Metadata {
  const q = one(searchParams, 'q');
  return { title: q ? `Rooms to rent in ${q}` : 'Rooms to rent', alternates: { canonical: '/rooms' } };
}

export default async function RoomsPage({ searchParams }: { searchParams: Params }) {
  const found = await searchRooms(searchParams);
  const q = one(searchParams, 'q');
  const hrefFor = (page: number) => {
    const p = new URLSearchParams();
    for (const k of Object.keys(searchParams)) if (k !== 'page' && one(searchParams, k)) p.set(k, one(searchParams, k));
    p.set('page', String(page));
    return `/rooms?${p}`;
  };
  return (
    <Shell>
      <SearchForm params={searchParams} />
      <h1 className="mb-4 mt-6 text-2xl font-extrabold text-[#001f52]">
        {found.total.toLocaleString()} {found.total === 1 ? 'room' : 'rooms'} to rent{q ? ` ${one(searchParams, 'radius') ? 'near' : 'in'} ${q}` : ''}
      </h1>
      <Results {...found} hrefFor={hrefFor} />
    </Shell>
  );
}
