export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import Link from 'next/link';
import { Shell } from '@/components/shell';
import { WantedCard } from '@/components/wanted-card';
import { btn, card, field } from '@/components/ui';
import { liveWanted } from '@/lib/data';
import { one, type Params } from '@/lib/search';
import { titleCase } from '@/lib/rooms';

export const metadata: Metadata = { title: 'People looking for a room', description: 'Room wanted adverts from people looking for a house share or flat share.', alternates: { canonical: '/wanted' } };

export default async function WantedPage({ searchParams }: { searchParams: Params }) {
  const town = one(searchParams, 'town').slice(0, 60).replace(/[{}",\\]/g, '');
  const rent = Number(one(searchParams, 'rent'));
  const who = one(searchParams, 'who'), job = one(searchParams, 'job'), by = one(searchParams, 'by');
  const amin = Number(one(searchParams, 'amin')), amax = Number(one(searchParams, 'amax'));
  const flag = (k: string) => one(searchParams, k) === '1';
  const all = await liveWanted();
  const ads = (all || []).filter((a) =>
    (!town || a.towns.includes(titleCase(town))) && (!(rent > 0) || a.budget_pcm >= rent) &&
    (!who || (who === 'couple' ? a.couple : !a.couple && a.gender === who)) &&
    (!job || a.occupation === job) && (!by || a.move_from <= by) &&
    (!(amin > 0) || (a.age != null && a.age >= amin)) && (!(amax > 0) || (a.age != null && a.age <= amax)) &&
    (!flag('nosmoke') || !a.smoker) && (!flag('nopets') || !a.has_pets) && (!flag('buddy') || a.buddy_up)).slice(0, 60);
  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-[#001f52]">People looking for a room</h1>
        <Link href="/post/wanted" className={btn}>Post a room wanted ad</Link>
      </div>
      <form method="get" className={`${card} my-5 space-y-3 p-3`}>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
          <input name="town" defaultValue={town} placeholder="Town, e.g. Bristol" aria-label="Town" className={field} />
          <input name="rent" type="number" min={0} defaultValue={rent || ''} placeholder="Your room's rent (pcm)" aria-label="Your room's rent per month" className={field} />
          <select name="who" defaultValue={who} aria-label="Looking for" className={field}><option value="">Anyone</option><option value="female">A woman</option><option value="male">A man</option><option value="couple">A couple</option></select>
          <select name="job" defaultValue={job} aria-label="Occupation" className={field}><option value="">Any occupation</option><option value="professional">Professional</option><option value="student">Student</option><option value="other">Other</option></select>
          <input name="amin" type="number" min={18} max={99} defaultValue={amin || ''} placeholder="Age from" aria-label="Age from" className={field} />
          <input name="amax" type="number" min={18} max={99} defaultValue={amax || ''} placeholder="Age to" aria-label="Age to" className={field} />
          <label className="flex items-center gap-2 text-sm text-slate-600"><span className="shrink-0">Moving by</span><input type="date" name="by" defaultValue={by} className={field} /></label>
          <button className={btn}>Filter</button>
        </div>
        <div className="flex flex-wrap gap-5 px-1 text-sm text-slate-700">
          {[['nosmoke', 'Non-smokers only'], ['nopets', 'No pets'], ['buddy', 'Happy to team up']].map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" name={k} value="1" defaultChecked={flag(k)} className="h-4 w-4 accent-[#007cf0]" />{l}</label>)}
        </div>
      </form>
      {!all ? <p className={`${card} p-8 text-center`}>This list is unavailable at the moment.</p>
        : ads.length ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{ads.map((a) => <WantedCard key={a.id} ad={a} />)}</div>
        : <p className={`${card} p-10 text-center text-slate-600`}>No room wanted ads match yet.</p>}
    </Shell>
  );
}
