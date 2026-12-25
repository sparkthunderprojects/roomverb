export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Shell } from '@/components/shell';
import { SearchForm } from '@/components/search-form';
import { Results } from '@/components/results';
import { paginate, type Params } from '@/lib/search';
import { liveRooms } from '@/lib/data';
import { slugTown } from '@/lib/rooms';

type Props = { params: { town: string }; searchParams: Params };
const nameOf = (slug: string) => slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function generateMetadata({ params }: Props): Metadata {
  const town = nameOf(params.town);
  return { title: `Rooms to rent in ${town}`, description: `House shares and flat shares in ${town}. See rents, photos and who you would be living with.`, alternates: { canonical: `/rooms-to-rent/${params.town}` } };
}

export default async function TownPage({ params, searchParams }: Props) {
  if (!/^[a-z0-9-]{2,60}$/.test(params.town)) notFound();
  const town = nameOf(params.town);
  const all = await liveRooms();
  const here = (all || []).filter((r) => slugTown(r.town) === params.town);
  const found = { ...paginate(here, searchParams), failed: !all };
  const areas = Array.from(here.reduce((m, r) => m.set(r.outcode, (m.get(r.outcode) || 0) + 1), new Map<string, number>())).sort((a, b) => b[1] - a[1]).slice(0, 24);
  return (
    <Shell>
      <SearchForm params={{ q: town }} />
      <h1 className="mt-6 text-2xl font-extrabold text-[#001f52]">Rooms to rent in {town}</h1>
      <p className="mb-4 mt-1 text-sm text-slate-600">{found.total} {found.total === 1 ? 'room' : 'rooms'} listed in {town} right now.</p>
      {areas.length > 1 && (
        <nav aria-label={`Areas in ${town}`} className="mb-4 flex flex-wrap gap-2">
          {areas.map(([code, count]) => <Link key={code} href={`/rooms?q=${code}`} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-medium text-slate-700 hover:border-blue-300">{code} <span className="text-slate-400">{count}</span></Link>)}
        </nav>
      )}
      <Results {...found} hrefFor={(p) => `/rooms-to-rent/${params.town}?page=${p}`} />
    </Shell>
  );
}
