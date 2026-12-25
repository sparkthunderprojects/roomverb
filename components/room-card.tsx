/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { BedDouble, MapPin, Users, ImageOff, Camera } from 'lucide-react';
import { SaveButton } from '@/components/save-button';
import { ADVERTISER, ROOM_TYPE, availability, isNew, money, type Room } from '@/lib/rooms';

export function RoomCard({ room, onSaveChange }: { room: Room & { room_images?: unknown[] }; onSaveChange?: (saved: boolean) => void }) {
  const photos = room.room_images?.length || 0;
  const tags = [room.bills_included && 'Bills included', room.couples_ok && 'Couples welcome', room.pets_considered && 'Pets considered', room.parking && 'Parking'].filter(Boolean) as string[];
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md sm:flex-row">
      <div className="relative h-52 shrink-0 bg-slate-100 sm:h-auto sm:min-h-[12rem] sm:w-60">
        {room.cover_url ? <img src={room.cover_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 grid place-items-center text-slate-300"><ImageOff className="h-8 w-8" /></div>}
        <span className="absolute left-3 top-3 rounded-full bg-[#001f52] px-2.5 py-1 text-xs font-semibold text-white">{availability(room.available_from)}</span>
        {isNew(room.created_at) && <span className="absolute right-3 top-3 rounded-full bg-[#007cf0] px-2.5 py-1 text-xs font-semibold text-white">New today</span>}
        {photos > 1 && <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium text-white"><Camera className="h-3.5 w-3.5" />{photos}</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <p className="text-xl font-extrabold text-[#001f52]">{money(room.rent_pcm)} <span className="text-sm font-medium text-slate-500">pcm{room.bills_included ? ', bills included' : ''}</span></p>
        <h3 className="mt-1 line-clamp-1 text-lg font-bold text-slate-900 group-hover:text-blue-700">
          <Link href={`/rooms/${room.id}`} className="after:absolute after:inset-0">{room.title}</Link>
        </h3>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-3.5 w-3.5" />{room.town}, {room.outcode}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          <span className="flex items-center gap-1"><BedDouble className="h-4 w-4 text-slate-400" />{ROOM_TYPE[room.room_type]}</span>
          {room.people_in_home != null && <span className="flex items-center gap-1"><Users className="h-4 w-4 text-slate-400" />{room.people_in_home} living there</span>}
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">{room.description}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {tags.slice(0, 3).map((t) => <span key={t} className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800">{t}</span>)}
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{ADVERTISER[room.advertiser_type]}</span>
          </div>
          <div className="relative z-10"><SaveButton roomId={room.id} onChange={onSaveChange} /></div>
        </div>
      </div>
    </article>
  );
}
