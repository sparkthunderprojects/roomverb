'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useUser } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { RoomCard } from '@/components/room-card';
import { card } from '@/components/ui';
import type { Room } from '@/lib/rooms';

export function SavedList() {
  const user = useUser();
  const [rooms, setRooms] = useState<Room[] | null>(null);
  useEffect(() => {
    if (!user) return;
    createSupabaseBrowserClient().from('saved').select('created_at, rooms(*)').eq('user_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => setRooms((data || []).map((r: any) => r.rooms).filter((r: any) => r && r.status === 'live')));
  }, [user]);
  if (user === null) return <p className={`${card} p-10 text-center text-slate-600`}><Link href="/login?redirect=/saved" className="font-semibold text-blue-700 underline">Log in</Link> to see your saved rooms.</p>;
  if (!rooms) return <div className="h-64 animate-pulse rounded-xl bg-slate-100" />;
  if (!rooms.length) return <p className={`${card} p-10 text-center text-slate-600`}>No saved rooms yet. <Link href="/rooms" className="font-semibold text-blue-700 underline">Find a room</Link></p>;
  return <div className="grid gap-4 lg:grid-cols-2">{rooms.map((r) => <RoomCard key={r.id} room={r} onSaveChange={(on) => !on && setRooms((l) => l!.filter((x) => x.id !== r.id))} />)}</div>;
}
