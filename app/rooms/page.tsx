export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import { Nav } from '@/components/nav';
import { Footer } from '@/components/footer';
import { SearchExperience } from '@/components/search/experience';
import { one, searchPage, type Params } from '@/lib/search';
import { card } from '@/components/ui';
import { parsePoly } from '@/lib/geo';

export function generateMetadata({ searchParams }: { searchParams: Params }): Metadata {
  const q = one(searchParams, 'q');
  return { title: q ? `Rooms to rent in ${q}` : 'Rooms to rent', alternates: { canonical: '/rooms' } };
}

export default async function RoomsPage({ searchParams }: { searchParams: Params }) {
  const found = await searchPage(searchParams);
  const query = new URLSearchParams();
  for (const k of Object.keys(searchParams)) if (k !== 'page' && one(searchParams, k)) query.set(k, one(searchParams, k));
  const uni = one(searchParams, 'uni'), q = one(searchParams, 'q');
  const place = parsePoly(one(searchParams, 'poly')) ? 'in your area' : uni ? `near ${uni} university` : q ? `${one(searchParams, 'radius') ? 'near' : 'in'} ${q}` : '';
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Nav />
      {found.failed
        ? <p className={`${card} m-6 p-8 text-center text-slate-600`}>Search is unavailable at the moment. Please try again shortly.</p>
        : <SearchExperience rooms={found.rooms} total={found.total} facets={found.facets} areas={found.areas} query={query.toString()} heading={`Rooms to rent${place ? ` ${place}` : ''}`} footer={<Footer />} />}
    </div>
  );
}
