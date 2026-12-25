export const runtime = 'edge';
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/shell';
import { ContactBox } from '@/components/contact-box';
import { ReportButton } from '@/components/report-button';
import { card } from '@/components/ui';
import { liveWanted } from '@/lib/data';
import { money, shortDate, today } from '@/lib/rooms';

// Adverts from individuals are kept out of search engines.
export const metadata: Metadata = { title: 'Room wanted', robots: { index: false } };

export default async function WantedAdPage({ params }: { params: { id: string } }) {
  const ad = (await liveWanted())?.find((a) => a.id === params.id);
  if (!ad) notFound();
  const name = ad.profiles?.display_name || 'this person';
  const rows: [string, string][] = [
    ['Looking in', ad.towns.join(', ')], ['Budget', `${money(ad.budget_pcm)} pcm`], ['Move from', ad.move_from <= today() ? 'Now' : shortDate(ad.move_from)],
    ['Age', ad.age ? String(ad.age) : 'Not given'], ['Occupation', ad.occupation], ['Couple', ad.couple ? 'Yes' : 'No'], ['Smoker', ad.smoker ? 'Yes' : 'No'], ['Has pets', ad.has_pets ? 'Yes' : 'No'], ['Gender', ad.gender === 'female' ? 'Woman' : ad.gender === 'male' ? 'Man' : 'Not given'], ['Would team up', ad.buddy_up ? 'Yes' : 'No'],
  ];
  return (
    <Shell>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-5">
          <h1 className="text-2xl font-extrabold text-[#001f52] sm:text-3xl">{ad.title}</h1>
          <div className={`${card} p-5`}><p className="whitespace-pre-line leading-relaxed text-slate-700">{ad.about}</p></div>
          <dl className={`${card} grid gap-x-8 gap-y-2 p-5 text-sm sm:grid-cols-2`}>
            {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium capitalize">{v}</dd></div>)}
          </dl>
        </div>
        <aside>
          <ContactBox wantedId={ad.id} ownerId={ad.owner_id} name={name} />
          <div className="mt-3"><ReportButton wantedId={ad.id} /></div>
        </aside>
      </div>
    </Shell>
  );
}
