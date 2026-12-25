export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import Link from 'next/link';
import { Shell } from '@/components/shell';
import { ShareButton } from '@/components/share-button';
import { btn, card } from '@/components/ui';
import { liveRooms, type PublicRoom } from '@/lib/data';
import { ADVERTISER, PROPERTY_TYPE, ROOM_TYPE, availability, money, weekly } from '@/lib/rooms';

export const metadata: Metadata = { title: 'Compare rooms', robots: { index: false } };

const yes = (v: boolean) => (v ? 'Yes' : 'No');
const ROWS: [string, (r: PublicRoom) => string][] = [
  ['Rent a month', (r) => money(r.rent_pcm)], ['Rent a week', (r) => money(weekly(r.rent_pcm))], ['Deposit', (r) => (r.deposit == null ? 'Ask' : money(r.deposit))],
  ['Bills included', (r) => yes(r.bills_included)], ['Area', (r) => `${r.town}, ${r.outcode}`], ['Room', (r) => ROOM_TYPE[r.room_type]], ['Home', (r) => PROPERTY_TYPE[r.property_type]],
  ['Available', (r) => availability(r.available_from).replace('Available ', '')], ['Furnished', (r) => yes(r.furnished)],
  ['People living there', (r) => (r.people_in_home == null ? 'Not said' : String(r.people_in_home))],
  ['Hoping you stay', (r) => (r.preferred_stay_months ? `${r.preferred_stay_months}+ months` : 'Flexible')],
  ['Couples', (r) => yes(r.couples_ok)], ['Pets', (r) => (r.pets_considered ? 'Considered' : 'No')], ['Smoking', (r) => (r.smoking_ok ? 'Allowed' : 'No')],
  ['Parking', (r) => yes(r.parking)], ['Garden or terrace', (r) => yes(r.garden)], ['Shared living room', (r) => yes(r.living_room)], ['Advertiser', (r) => ADVERTISER[r.advertiser_type]],
];

export default async function ComparePage({ searchParams }: { searchParams: { ids?: string } }) {
  const ids = String(searchParams.ids || '').split(',').filter(Boolean).slice(0, 4);
  const all = (await liveRooms()) || [];
  const rooms = ids.map((id) => all.find((r) => r.id === id)).filter(Boolean) as PublicRoom[];
  return (
    <Shell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-[#001f52]">Compare rooms</h1>
        {rooms.length > 1 && <ShareButton title="Rooms I am comparing on Roomverb" />}
      </div>
      {rooms.length === 0 ? (
        <div className={`${card} p-10 text-center`}>
          <p className="text-slate-600">Press Compare on up to four rooms in your search results, then come back here.</p>
          <Link href="/rooms" className={`${btn} mt-4`}>Find rooms</Link>
        </div>
      ) : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[600px] table-fixed text-sm">
            <thead>
              <tr>
                <th className="w-40 p-3"><span className="sr-only">Detail</span></th>
                {rooms.map((r) => (
                  <th key={r.id} scope="col" className="p-3 text-left align-top">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {r.cover_url && <img src={r.cover_url} alt="" className="mb-2 h-28 w-full rounded-lg object-cover" />}
                    <Link href={`/rooms/${r.id}`} className="font-bold text-blue-700 hover:underline">{r.title}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([label, value]) => (
                <tr key={label} className="border-t border-slate-100">
                  <th scope="row" className="p-3 text-left font-medium text-slate-500">{label}</th>
                  {rooms.map((r) => <td key={r.id} className="p-3 font-medium text-slate-900">{value(r)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Shell>
  );
}
