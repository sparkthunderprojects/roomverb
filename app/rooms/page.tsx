export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { SearchForm } from '@/components/search-form';
import { Results } from '@/components/results';
import { SaveSearch } from '@/components/saved-searches';
import { PAGE_SIZE, one, searchRooms, type Params } from '@/lib/search';

export function generateMetadata({ searchParams }: { searchParams: Params }): Metadata {
  const q = one(searchParams, 'q');
  return { title: q ? `Rooms to rent in ${q}` : 'Rooms to rent', alternates: { canonical: '/rooms' } };
}

export default async function RoomsPage({ searchParams }: { searchParams: Params }) {
  const found = await searchRooms(searchParams);
  const q = one(searchParams, 'q');
  const query = new URLSearchParams();
  for (const k of Object.keys(searchParams)) if (k !== 'page' && one(searchParams, k)) query.set(k, one(searchParams, k));
  const uni = one(searchParams, 'uni');
  const place = uni ? `near ${uni} university` : q ? `${one(searchParams, 'radius') ? 'near' : 'in'} ${q}` : '';
  const hrefFor = (page: number) => {
    const p = new URLSearchParams(query);
    p.set('page', String(page));
    return `/rooms?${p}`;
  };
  return (
    <Shell>
      <SearchForm params={searchParams} />
      <div className="mb-4 mt-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#001f52]">{found.total.toLocaleString()} {found.total === 1 ? 'room' : 'rooms'} to rent{place ? ` ${place}` : ''}</h1>
          {found.total > PAGE_SIZE && <p className="text-sm text-slate-500">Showing {(found.page - 1) * PAGE_SIZE + 1} to {Math.min(found.page * PAGE_SIZE, found.total)}</p>}
        </div>
        {query.toString() && <SaveSearch query={query.toString()} name={[`Rooms ${place || 'anywhere'}`, one(searchParams, 'max') && `up to £${one(searchParams, 'max')}`].filter(Boolean).join(', ')} />}
      </div>
      <Results {...found} hrefFor={hrefFor} />
    </Shell>
  );
}
