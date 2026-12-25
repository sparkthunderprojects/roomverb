export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Nav } from '@/components/nav';
import { Footer } from '@/components/footer';
import { SearchExperience } from '@/components/search/experience';
import { searchPage } from '@/lib/search';

type Props = { params: { town: string } };
const nameOf = (slug: string) => slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function generateMetadata({ params }: Props): Metadata {
  const town = nameOf(params.town);
  return { title: `Rooms to rent in ${town}`, description: `House shares and flat shares in ${town}. See rents, photos and who you would be living with.`, alternates: { canonical: `/rooms-to-rent/${params.town}` } };
}

export default async function TownPage({ params }: Props) {
  if (!/^[a-z0-9-]{2,60}$/.test(params.town)) notFound();
  const town = nameOf(params.town);
  const found = await searchPage({ q: town });
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Nav />
      <SearchExperience rooms={found.rooms} total={found.total} facets={found.facets} areas={found.areas} query={new URLSearchParams({ q: town }).toString()} heading={`Rooms to rent in ${town}`} townSlug={params.town} footer={<Footer />} />
    </div>
  );
}
