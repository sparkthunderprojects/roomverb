'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useState } from 'react';
import { BedDouble, Camera, ChevronLeft, ChevronRight, Eye, Home, Mail, MapPin, Users } from 'lucide-react';
import { SaveButton } from '@/components/save-button';
import { CompareButton } from '@/components/search/compare';
import { BudgetFit } from '@/components/search/budget';
import { ADVERTISER, PROPERTY_TYPE, ROOM_TYPE, availability, isNew, money, shortDate, weekly } from '@/lib/rooms';
import type { PublicRoom } from '@/lib/data';

export const photosOf = (r: PublicRoom) => {
  const list = [...r.room_images].sort((a, b) => a.position - b.position).map((i) => i.url);
  return list.length ? list : r.cover_url ? [r.cover_url] : [];
};
export const tagsOf = (r: PublicRoom) => [r.bills_included && 'Bills included', r.couples_ok && 'Couples welcome', r.pets_considered && 'Pets considered', r.parking && 'Parking', r.garden && 'Garden', r.short_term && 'Short term'].filter(Boolean) as string[];

export function Price({ rent, weeklyMode, big = 'text-2xl' }: { rent: number; weeklyMode: boolean; big?: string }) {
  return (
    <>
      <p className={`${big} font-extrabold leading-tight`}>{money(weeklyMode ? weekly(rent) : rent)} <span className="text-sm font-semibold opacity-90">{weeklyMode ? 'a week' : 'a month'}</span></p>
      <p className="text-[11px] opacity-90">{weeklyMode ? `${money(rent)} a month` : `${money(weekly(rent))} a week`}</p>
    </>
  );
}

/** Main photo with a column of thumbnails and a price bar. */
function ResultGallery({ room, weeklyMode, thumbs, className, onMore }: { room: PublicRoom; weeklyMode: boolean; thumbs: boolean; className: string; onMore?: () => void }) {
  const images = photosOf(room);
  const n = images.length;
  const [i, setI] = useState(0);
  const go = (d: number) => () => setI((v) => (v + d + n) % n);
  const others = images.map((src, idx) => ({ src, idx })).filter((x) => x.idx !== i).slice(0, 3);
  const arrow = 'absolute top-[40%] -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-slate-800 shadow hover:bg-white';
  return (
    <div className={`flex gap-[3px] bg-white ${className}`}>
      <div className="relative min-w-0 flex-1 overflow-hidden bg-slate-100">
        {n ? <img src={images[i] || images[0]} alt={room.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          : <div className="absolute inset-0 flex items-center justify-center pb-16 text-sm text-slate-400">No photos yet</div>}
        <div className="absolute left-2 top-2 flex max-w-[92%] flex-wrap items-start gap-1.5">
          {n > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-[#001f52]/90 px-2 py-1 text-[11px] font-semibold text-white"><Camera className="h-3 w-3" />{i + 1}/{n}</span>}
          {isNew(room.created_at) && <span className="rounded-md bg-[#007cf0] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white">New today</span>}
          <BudgetFit rent={room.rent_pcm} />
        </div>
        {n > 1 && (
          <>
            <button type="button" onClick={go(-1)} aria-label="Previous photo" className={`${arrow} left-2`}><ChevronLeft className="h-4 w-4" /></button>
            <button type="button" onClick={go(1)} aria-label="Next photo" className={`${arrow} right-2`}><ChevronRight className="h-4 w-4" /></button>
          </>
        )}
        <div className="absolute inset-x-0 bottom-0 flex min-h-[4.25rem] items-stretch text-white">
          <div className="flex min-w-0 flex-1 flex-col justify-center bg-[#001f52] px-3.5 py-2"><Price rent={room.rent_pcm} weeklyMode={weeklyMode} /></div>
          <div className="flex w-28 shrink-0 items-center justify-center bg-[#007cf0] px-2 text-center text-[11px] font-bold uppercase tracking-wide">{availability(room.available_from)}</div>
        </div>
      </div>
      {thumbs && n > 1 && (
        <div className="hidden w-[110px] grid-rows-3 gap-[3px] sm:grid">
          {[0, 1, 2].map((slot) => {
            const t = others[slot];
            if (!t) return <div key={slot} className="bg-slate-100" />;
            const last = slot === 2 && n > 4;
            return (
              <button key={t.idx} type="button" onClick={() => (last && onMore ? onMore() : setI(t.idx))} aria-label={last ? `See all ${n} photos` : `Show photo ${t.idx + 1}`} className="relative overflow-hidden bg-slate-100">
                <img src={t.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                {last && <span className="absolute inset-0 flex items-center justify-center bg-[#001f52]/55 text-sm font-bold text-white">+{n - 4}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const small = 'inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-700 hover:border-blue-300';

export function ListCard({ room, weeklyMode, onQuickView }: { room: PublicRoom; weeklyMode: boolean; onQuickView: (id: string) => void }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md md:flex-row">
      <ResultGallery room={room} weeklyMode={weeklyMode} thumbs className="h-72 shrink-0 md:h-auto md:min-h-[18.5rem] md:w-[27rem]" onMore={() => onQuickView(room.id)} />
      <div className="flex min-w-0 flex-1 flex-col p-4 md:px-5">
        <Link href={`/rooms/${room.id}`}>
          <h2 className="line-clamp-1 text-lg font-bold text-slate-900 group-hover:text-blue-700">{room.title}</h2>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-3.5 w-3.5 text-slate-400" />{room.town}, {room.outcode}</p>
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
          <span className="flex items-center gap-1"><BedDouble className="h-4 w-4 text-slate-400" />{ROOM_TYPE[room.room_type]}</span>
          <span className="flex items-center gap-1"><Home className="h-4 w-4 text-slate-400" />{PROPERTY_TYPE[room.property_type]}</span>
          {room.people_in_home != null && <span className="flex items-center gap-1"><Users className="h-4 w-4 text-slate-400" />{room.people_in_home} living there</span>}
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">{room.description}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{tagsOf(room).slice(0, 4).map((t) => <span key={t} className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800">{t}</span>)}</div>
        <div className="mt-auto pt-3">
          <p className="border-t border-slate-100 pt-3 text-xs text-slate-500"><span className="font-semibold text-slate-700">{room.profiles?.display_name || 'Advertiser'}</span> · {ADVERTISER[room.advertiser_type]} · Listed on {shortDate(room.created_at)}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => onQuickView(room.id)} className={small}><Eye className="h-4 w-4" />Quick view</button>
            <CompareButton room={room} />
            <Link href={`/rooms/${room.id}#message`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#001f52] px-3 text-sm font-semibold text-white hover:bg-[#0a3170]"><Mail className="h-4 w-4" />Message</Link>
            <SaveButton roomId={room.id} withLabel />
          </div>
        </div>
      </div>
    </article>
  );
}

export function CompactCard({ room, weeklyMode, highlighted, onHover, onQuickView }: { room: PublicRoom; weeklyMode: boolean; highlighted?: boolean; onHover?: (id: string | null) => void; onQuickView: (id: string) => void }) {
  return (
    <article onMouseEnter={() => onHover?.(room.id)} onMouseLeave={() => onHover?.(null)} className={`overflow-hidden rounded-xl border bg-white shadow-sm transition ${highlighted ? 'border-[#007cf0] ring-2 ring-[#007cf0]/20' : 'border-slate-200'}`}>
      <ResultGallery room={room} weeklyMode={weeklyMode} thumbs={false} className="h-56 w-full" />
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/rooms/${room.id}`} className="min-w-0">
            <p className="text-xs font-semibold text-slate-700">{ROOM_TYPE[room.room_type]} • {PROPERTY_TYPE[room.property_type]}{room.bills_included ? ' • bills included' : ''}</p>
            <h2 className="mt-0.5 line-clamp-1 text-sm font-semibold text-slate-800 hover:text-blue-700">{room.title}</h2>
            <p className="text-xs text-slate-500">{room.town}, {room.outcode}</p>
          </Link>
          <SaveButton roomId={room.id} />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
          <CompareButton room={room} />
          <button type="button" onClick={() => onQuickView(room.id)} className={small}><Eye className="h-4 w-4" />Quick view</button>
        </div>
      </div>
    </article>
  );
}
