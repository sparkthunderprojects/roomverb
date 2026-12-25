export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BedDouble, UserSearch } from 'lucide-react';
import { Shell } from '@/components/shell';
import { card } from '@/components/ui';

export const metadata: Metadata = { title: 'Post an ad', robots: { index: false } };

export default function PostPage() {
  return (
    <Shell narrow>
      <h1 className="text-2xl font-extrabold text-[#001f52]">What would you like to post?</h1>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {([['/post/room', BedDouble, 'I have a room', 'Landlords, flatmates and agents.'], ['/post/wanted', UserSearch, 'I need a room', 'Let advertisers find and message you.']] as const).map(([h, Icon, t, s]) => (
          <Link key={h} href={h} className={`${card} p-6 transition hover:border-blue-300 hover:shadow-md`}>
            <Icon className="h-8 w-8 text-[#007cf0]" />
            <h2 className="mt-3 text-lg font-bold text-[#001f52]">{t}</h2>
            <p className="mt-1 text-sm text-slate-600">{s}</p>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
