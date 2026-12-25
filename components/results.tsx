import Link from 'next/link';
import { RoomCard } from '@/components/room-card';
import { MapLazy } from '@/components/map-lazy';
import { btnQuiet, card, btn } from '@/components/ui';
import { PAGE_SIZE } from '@/lib/search';
import { money, type Room } from '@/lib/rooms';

export function Results({ rooms, total, page, failed, hrefFor }: { rooms: Room[]; total: number; page: number; failed: boolean; hrefFor: (page: number) => string }) {
  if (failed) return <p className={`${card} p-8 text-center text-slate-600`}>Search is unavailable at the moment. Please try again shortly.</p>;
  if (!rooms.length) {
    return (
      <div className={`${card} p-10 text-center`}>
        <h2 className="text-lg font-bold">No rooms match yet</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">Try a wider distance or fewer filters, or post a room wanted ad so landlords and flatmates can contact you.</p>
        <Link href="/post/wanted" className={`${btn} mt-4`}>Post a room wanted ad</Link>
      </div>
    );
  }
  const pins = rooms.filter((r) => r.latitude != null && r.longitude != null).map((r) => ({ id: r.id, lat: r.latitude!, lng: r.longitude!, label: money(r.rent_pcm), title: r.title }));
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="order-2 space-y-4 lg:order-1">
        {rooms.map((r) => <RoomCard key={r.id} room={r} />)}
        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between pt-2">
            {page > 1 ? <Link href={hrefFor(page - 1)} className={btnQuiet}>Previous</Link> : <span />}
            <span className="text-sm text-slate-500">Page {page} of {Math.ceil(total / PAGE_SIZE)}</span>
            {page * PAGE_SIZE < total ? <Link href={hrefFor(page + 1)} className={btnQuiet}>Next</Link> : <span />}
          </div>
        )}
      </div>
      {pins.length > 0 && <div className="order-1 lg:order-2"><div className="lg:sticky lg:top-24"><MapLazy pins={pins} className="h-64 lg:h-[34rem]" /></div></div>}
    </div>
  );
}
