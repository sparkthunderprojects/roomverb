export const runtime = 'edge';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { SavedList } from '@/components/saved-list';
import { SavedSearches } from '@/components/saved-searches';

export const metadata: Metadata = { title: 'Saved rooms', robots: { index: false } };

export default function Page() {
  return <Shell><SavedSearches /><h1 className="mb-5 text-2xl font-extrabold text-[#001f52]">Saved rooms</h1><SavedList /></Shell>;
}
