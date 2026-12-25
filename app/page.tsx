export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { ArrowRight, Search, UserPlus, Megaphone, ShieldCheck } from 'lucide-react';
import { Nav } from '@/components/nav';
import { Footer } from '@/components/footer';
import { RoomCard } from '@/components/room-card';
import { liveRooms } from '@/lib/data';
import { slugTown } from '@/lib/rooms';
import { field, card } from '@/components/ui';

const CITIES = ['London', 'Manchester', 'Birmingham', 'Leeds', 'Bristol', 'Glasgow', 'Edinburgh', 'Liverpool'];
const ways = [
  [Search, 'Find a room', 'Filter by rent, distance, bills, pets and more, then message the advertiser.', '/rooms'],
  [Megaphone, 'Advertise a room', 'Add photos and house details. Your exact address stays private.', '/post/room'],
  [UserPlus, 'Post a room wanted ad', 'Say where you want to live and your budget, and let rooms come to you.', '/post/wanted'],
  [ShieldCheck, 'Stay safe', 'How to view, check who you are dealing with and spot a scam.', '/safety'],
] as const;

export default async function HomePage() {
  const all = (await liveRooms()) || [];
  const latest = all.slice(0, 6);
  return (
    <div className="min-h-screen bg-slate-50">
      <Nav />
      <section className="relative flex min-h-[520px] items-center justify-center bg-[#001f52] bg-[url('/home-hero-small.webp')] bg-cover bg-center px-4 py-16 text-center text-white sm:min-h-[600px] sm:bg-[url('/home-hero.webp')]">
        <div className="absolute inset-0 bg-gradient-to-b from-[#001f52]/80 via-[#001f52]/55 to-[#001f52]/45" aria-hidden />
        <div className="relative z-10 w-full">
        <h1 className="text-4xl font-extrabold tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] sm:text-5xl">Find your room. Find your people.</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-white drop-shadow">Rooms to rent in house shares and flat shares across the UK.{all.length > 1 ? ` ${all.length.toLocaleString('en-GB')} rooms listed now.` : ''}</p>
        <form action="/rooms" method="get" className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl bg-white p-3 text-left shadow-xl sm:flex-row">
          <input name="q" placeholder="Town or postcode" aria-label="Town or postcode" className={`${field} flex-1`} />
          <select name="max" aria-label="Maximum rent" className={`${field} sm:w-44`} defaultValue="">
            <option value="">Any rent</option>
            {[500, 700, 900, 1200, 1500].map((n) => <option key={n} value={n}>Up to £{n.toLocaleString()} pcm</option>)}
          </select>
          <button className="rounded-lg bg-[#007cf0] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0069cc]">Search rooms</button>
        </form>
        <p className="mt-3 flex justify-center gap-5 text-sm font-semibold"><Link href="/rooms" className="underline">All search filters</Link><Link href="/wanted" className="underline">Find a flatmate</Link></p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {CITIES.map((c) => <Link key={c} href={`/rooms-to-rent/${slugTown(c)}`} className="rounded-full bg-[#001f52]/60 px-3.5 py-1.5 text-sm font-medium backdrop-blur hover:bg-[#001f52]/80">{c}</Link>)}
        </div>
        </div>
      </section>
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ways.map(([Icon, title, text, href]) => (
            <Link key={href} href={href} className={`${card} p-6 transition hover:shadow-md`}>
              <Icon className="h-7 w-7 text-[#007cf0]" />
              <h2 className="mt-3 text-lg font-bold text-[#001f52]">{title}</h2>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </Link>
          ))}
        </div>
        {latest.length > 0 && (
          <section className="mt-12">
            <div className="mb-4 flex items-end justify-between">
              <h2 className="text-2xl font-extrabold text-[#001f52]">Just added</h2>
              <Link href="/rooms" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline">See all rooms <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">{latest.map((r) => <RoomCard key={r.id} room={r} />)}</div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
