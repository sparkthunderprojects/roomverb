import Link from 'next/link';
import { money, shortDate, today, type Wanted } from '@/lib/rooms';
import { card } from '@/components/ui';

export function WantedCard({ ad }: { ad: Wanted }) {
  return (
    <article className={`${card} relative p-5 transition hover:shadow-md`}>
      <p className="text-lg font-extrabold text-[#001f52]">{money(ad.budget_pcm)} <span className="text-sm font-medium text-slate-500">pcm budget</span></p>
      <h2 className="mt-1 line-clamp-1 font-bold"><Link href={`/wanted/${ad.id}`} className="after:absolute after:inset-0">{ad.title}</Link></h2>
      <p className="mt-1 text-sm text-slate-500">{ad.towns.join(', ')}</p>
      <p className="mt-2 line-clamp-3 text-sm text-slate-600">{ad.about}</p>
      <p className="mt-3 text-xs font-medium text-slate-500">{ad.move_from <= today() ? 'Ready to move now' : `Moving from ${shortDate(ad.move_from)}`}{ad.age ? ` · ${ad.age}` : ''} · {ad.occupation}{ad.couple ? ' · couple' : ''}{ad.buddy_up ? ' · happy to team up' : ''}</p>
    </article>
  );
}
