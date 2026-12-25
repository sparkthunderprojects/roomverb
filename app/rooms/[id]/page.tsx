export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { MapPin } from 'lucide-react';
import { Shell } from '@/components/shell';
import { Gallery } from '@/components/gallery';
import { ContactBox } from '@/components/contact-box';
import { ReportButton } from '@/components/report-button';
import { SaveButton } from '@/components/save-button';
import { ShareButton } from '@/components/share-button';
import { RoomCard } from '@/components/room-card';
import { MapLazy } from '@/components/map-lazy';
import { card } from '@/components/ui';
import { CompareBar, CompareButton } from '@/components/search/compare';
import { NearbyPlaces } from '@/components/nearby-places';
import { BroadbandBox } from '@/components/broadband-box';
import { liveRooms, type PublicRoom } from '@/lib/data';
import { SITE_URL } from '@/lib/site';
import { ADVERTISER, DAYS, HOUSEHOLD_GENDER, HOUSEHOLD_JOB, PROPERTY_TYPE, ROOM_TYPE, SAMPLE_OWNER, ageRange, availability, money, slugTown, weekly } from '@/lib/rooms';

const getRoom = cache(async (id: string): Promise<PublicRoom | null> => {
  const all = await liveRooms();
  if (!all) throw new Error('Room is temporarily unavailable');
  return all.find((r) => r.id === id) || null;
});

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const r = await getRoom(params.id);
  if (!r) return { title: 'Room not available', robots: { index: false } };
  return {
    title: `${r.title}, ${r.town} ${r.outcode}`,
    description: `${ROOM_TYPE[r.room_type]} in ${r.town} for ${money(r.rent_pcm)} a month. ${r.description.slice(0, 120)}`,
    alternates: { canonical: `/rooms/${r.id}` },
    ...(r.owner_id === SAMPLE_OWNER ? { robots: { index: false } } : {}),
    openGraph: r.cover_url ? { images: [r.cover_url] } : undefined,
  };
}

export default async function RoomPage({ params }: { params: { id: string } }) {
  const r = await getRoom(params.id);
  if (!r) notFound();
  const name = r.profiles?.display_name || 'the advertiser';
  const images = [...r.room_images].sort((a, b) => a.position - b.position).map((i) => i.url);
  const yes = (v: boolean) => (v ? 'Yes' : 'No');
  const groups: [string, [string, string | number | null][]][] = [
    ['The room', [['Room', ROOM_TYPE[r.room_type]], ['Available', availability(r.available_from).replace('Available ', '')], ['Furnished', yes(r.furnished)], ['Deposit', r.deposit == null ? 'Ask advertiser' : money(r.deposit)], ['Bills included', yes(r.bills_included)], ['Hoping you stay', r.preferred_stay_months ? `${r.preferred_stay_months}+ months` : null], ['Longest stay', r.max_stay_months ? `${r.max_stay_months} months` : null], ['Rooms available', r.rooms_available], ['Days', r.days_available === 'all' ? null : DAYS[r.days_available]], ['Short term', r.short_term ? 'Yes' : null]]],
    ['The home', [['Type', PROPERTY_TYPE[r.property_type]], ['Rooms in home', r.rooms_in_home], ['People living there', r.people_in_home], ['Broadband', yes(r.broadband)], ['Parking', yes(r.parking)], ['Garden or terrace', yes(r.garden)], ['Pets already there', yes(r.has_pets)], ['Shared living room', yes(r.living_room)], ['Disabled access', yes(r.disabled_access)], ['Household', r.household_gender ? HOUSEHOLD_GENDER[r.household_gender] : null], ['Housemates are', r.household_occupation ? HOUSEHOLD_JOB[r.household_occupation] : null], ['Housemate ages', ageRange(r.household_min_age, r.household_max_age)]]],
    ['Who it suits', [['Couples', yes(r.couples_ok)], ['Smoking', r.smoking_ok ? 'Allowed' : 'Not allowed'], ['Pets', r.pets_considered ? 'Considered' : 'No'], ['Occupation', r.preferred_occupation === 'any' ? 'Anyone' : r.preferred_occupation === 'student' ? 'Students preferred' : 'Professionals preferred'], ['Gender', r.preferred_gender === 'any' ? 'Anyone' : r.preferred_gender === 'female' ? 'Women preferred' : 'Men preferred'], ['Ages', ageRange(r.min_age, r.max_age)], ['Diet', r.vegetarian_preferred ? 'Vegetarian or vegan home' : null]]],
  ];
  const others = ((await liveRooms()) || []).filter((o) => o.owner_id === r.owner_id && o.id !== r.id).slice(0, 4);
  const similar = ((await liveRooms()) || []).filter((o) => o.id !== r.id && o.town === r.town && o.room_type === r.room_type).map((o) => o.rent_pcm).sort((a, b) => a - b);
  const median = similar.length >= 3 ? Math.round((similar[Math.floor((similar.length - 1) / 2)] + similar[Math.ceil((similar.length - 1) / 2)]) / 2) : null;
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Room', name: r.title, description: r.description.slice(0, 300), url: `${SITE_URL}/rooms/${r.id}`,
    ...(images.length ? { image: images } : {}),
    address: { '@type': 'PostalAddress', addressLocality: r.town, postalCode: r.outcode, addressCountry: 'GB' },
  };
  return (
    <Shell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <nav className="mb-4 text-sm text-slate-500"><Link href="/rooms" className="hover:underline">Rooms</Link> / <Link href={`/rooms-to-rent/${slugTown(r.town)}`} className="hover:underline">{r.town}</Link></nav>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Gallery images={images} alt={r.title} />
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-2xl font-extrabold text-[#001f52] sm:text-3xl">{r.title}</h1>
              <div className="flex gap-2"><ShareButton title={r.title} /><CompareButton room={r} /><SaveButton roomId={r.id} withLabel /></div>
            </div>
            <p className="mt-1 flex items-center gap-1 text-slate-500"><MapPin className="h-4 w-4" />{r.town}, {r.outcode}<span className="ml-2 text-xs">Ad reference {r.ref}</span></p>
            <p className="mt-3 text-3xl font-extrabold text-[#001f52]">{money(r.rent_pcm)} <span className="text-base font-medium text-slate-500">pcm ({money(weekly(r.rent_pcm))} a week)</span></p>
            {median != null && (
              <p className="mt-1 text-sm text-slate-600">
                {r.rent_pcm === median ? 'The same as' : `${money(Math.abs(r.rent_pcm - median))} a month ${r.rent_pcm < median ? 'less than' : 'more than'}`} the middle rent of {similar.length} other {ROOM_TYPE[r.room_type].toLowerCase()} adverts in {r.town} on Roomverb ({money(median)}).
              </p>
            )}
          </div>
          <div className={`${card} p-5`}>
            <h2 className="mb-2 text-lg font-bold text-[#001f52]">About this room</h2>
            <p className="whitespace-pre-line leading-relaxed text-slate-700">{r.description}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {groups.map(([title, rows]) => (
              <div key={title} className={`${card} p-5`}>
                <h2 className="mb-2 font-bold text-[#001f52]">{title}</h2>
                <dl className="space-y-1.5 text-sm">
                  {rows.filter(([, v]) => v != null).map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
                </dl>
              </div>
            ))}
          </div>
          {r.latitude != null && r.longitude != null && (
            <div>
              <h2 className="mb-2 text-lg font-bold text-[#001f52]">Approximate area</h2>
              <MapLazy area pins={[{ id: r.id, lat: r.latitude, lng: r.longitude, label: '', title: r.title }]} />
            </div>
          )}
          {r.latitude != null && r.longitude != null && (
            <>
              <NearbyPlaces lat={r.latitude} lng={r.longitude} />
              <BroadbandBox lat={r.latitude} lng={r.longitude} />
            </>
          )}
          {others.length > 0 && (
            <div>
              <h2 className="mb-2 text-lg font-bold text-[#001f52]">More from this advertiser</h2>
              <div className="space-y-4">{others.map((o) => <RoomCard key={o.id} room={o} />)}</div>
            </div>
          )}
        </div>
        <aside className="space-y-4">
          <div id="message" className="scroll-mt-24 lg:sticky lg:top-24">
            <p className="mb-2 text-sm text-slate-600">Advertised by <strong>{name}</strong>, {ADVERTISER[r.advertiser_type].toLowerCase()}</p>
            <ContactBox roomId={r.id} ownerId={r.owner_id} name={name} />
            <div className="mt-3"><ReportButton roomId={r.id} /></div>
          </div>
        </aside>
      </div>
      <a href="#message" className="fixed bottom-4 left-4 right-4 z-40 rounded-xl bg-[#001f52] py-3 text-center text-sm font-semibold text-white shadow-xl lg:hidden">Message {name} · {money(r.rent_pcm)} pcm</a>
      <div className="h-16 lg:hidden" />
      <CompareBar />
    </Shell>
  );
}
