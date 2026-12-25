'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Mail, MapPin, X } from 'lucide-react';
import { SaveButton } from '@/components/save-button';
import { CompareButton } from '@/components/search/compare';
import { photosOf, tagsOf, Price } from '@/components/search/cards';
import { NearbyPlaces } from '@/components/nearby-places';
import { ADVERTISER, PROPERTY_TYPE, ROOM_TYPE, availability, money, shortDate } from '@/lib/rooms';
import type { PublicRoom } from '@/lib/data';

/** Slide-over preview of a room. Previous and Next move through the current search. */
export function QuickView({ rooms, openId, weeklyMode, onChange }: { rooms: PublicRoom[]; openId: string | null; weeklyMode: boolean; onChange: (id: string | null) => void }) {
  const index = rooms.findIndex((r) => r.id === openId);
  const r = index >= 0 ? rooms[index] : null;
  const [photo, setPhoto] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const open = !!r;
  const step = (d: number) => onChange(rooms[(index + d + rooms.length) % rooms.length].id);

  useEffect(() => { setPhoto(0); }, [openId]);
  useEffect(() => {
    if (!open) return;
    const before = document.body.style.overflow;
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    return () => { document.body.style.overflow = before; opener?.focus(); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChange(null);
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index, rooms]);

  if (!r) return null;
  const images = photosOf(r);
  const facts: [string, string][] = [
    ['Room', ROOM_TYPE[r.room_type]], ['Home', PROPERTY_TYPE[r.property_type]], ['Available', availability(r.available_from).replace('Available ', '')],
    ['Deposit', r.deposit == null ? 'Ask' : money(r.deposit)], ['Bills', r.bills_included ? 'Included' : 'Not included'], ['Furnished', r.furnished ? 'Yes' : 'No'],
    ...(r.people_in_home != null ? [['Living there', String(r.people_in_home)] as [string, string]] : []),
    ...(r.preferred_stay_months ? [['Stay', `${r.preferred_stay_months}+ months`] as [string, string]] : []),
  ];
  const nav = 'inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50';
  return (
    <div className="fixed inset-0 z-[1300] bg-slate-900/50" onClick={() => onChange(null)}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={r.title} onClick={(e) => e.stopPropagation()} className="ml-auto flex h-full w-full max-w-xl flex-col bg-white shadow-2xl outline-none">
        <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2.5">
          <button type="button" onClick={() => step(-1)} className={nav} aria-label="Previous room"><ChevronLeft className="h-4 w-4" />Previous</button>
          <span className="text-xs text-slate-500">{index + 1} of {rooms.length}</span>
          <button type="button" onClick={() => step(1)} className={nav} aria-label="Next room">Next<ChevronRight className="h-4 w-4" /></button>
          <button type="button" onClick={() => onChange(null)} aria-label="Close quick view" className="ml-auto rounded-full p-2 text-slate-600 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="relative h-64 bg-slate-100 sm:h-72">
            {images.length ? <img src={images[photo] || images[0]} alt={r.title} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-sm text-slate-400">No photos yet</div>}
            {images.length > 1 && (
              <>
                <button type="button" onClick={() => setPhoto((photo - 1 + images.length) % images.length)} aria-label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow"><ChevronLeft className="h-5 w-5" /></button>
                <button type="button" onClick={() => setPhoto((photo + 1) % images.length)} aria-label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow"><ChevronRight className="h-5 w-5" /></button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-1 overflow-x-auto p-1">
              {images.map((src, i) => (
                <button key={src + i} type="button" onClick={() => setPhoto(i)} aria-label={`Show photo ${i + 1}`} className={`h-14 w-20 shrink-0 overflow-hidden ${i === photo ? 'ring-2 ring-[#007cf0]' : ''}`}><img src={src} alt="" loading="lazy" className="h-full w-full object-cover" /></button>
              ))}
            </div>
          )}
          <div className="space-y-4 p-5">
            <div className="text-[#001f52]"><Price rent={r.rent_pcm} weeklyMode={weeklyMode} big="text-3xl" /></div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{r.title}</h2>
              <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-3.5 w-3.5" />{r.town}, {r.outcode} · Ad reference {r.ref}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {facts.map(([k, v]) => <div key={k} className="rounded-lg bg-slate-50 px-3 py-2"><p className="text-[11px] text-slate-500">{k}</p><p className="text-sm font-semibold text-slate-900">{v}</p></div>)}
            </div>
            <div className="flex flex-wrap gap-1.5">{tagsOf(r).map((t) => <span key={t} className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800">{t}</span>)}</div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{r.description}</p>
            <NearbyPlaces key={r.id} lat={r.latitude} lng={r.longitude} />
            <p className="text-xs text-slate-500">{r.profiles?.display_name || 'Advertiser'}, {ADVERTISER[r.advertiser_type].toLowerCase()}. Listed on {shortDate(r.created_at)}.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 p-3">
          <Link href={`/rooms/${r.id}#message`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#001f52] px-3 text-sm font-semibold text-white"><Mail className="h-4 w-4" />Message</Link>
          <SaveButton roomId={r.id} withLabel />
          <CompareButton room={r} />
          <Link href={`/rooms/${r.id}`} className="ml-auto text-sm font-semibold text-blue-700 hover:underline">View full advert</Link>
        </div>
      </div>
    </div>
  );
}
