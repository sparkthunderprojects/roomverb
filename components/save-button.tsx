'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { useUser } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

// One query per visit for all the hearts, kept in the browser after that.
let cache: { user: string; ids: Promise<Set<string>> } | null = null;
const keyFor = (user: string) => `rv-saved-${user}`;
const remember = (user: string, ids: Set<string>) => { try { sessionStorage.setItem(keyFor(user), JSON.stringify(Array.from(ids))); } catch {} };
async function load(user: string): Promise<Set<string>> {
  try {
    const kept = sessionStorage.getItem(keyFor(user));
    if (kept) return new Set<string>(JSON.parse(kept));
  } catch {}
  const { data, error } = await createSupabaseBrowserClient().from('saved').select('room_id');
  const ids = new Set<string>((data || []).map((r: any) => r.room_id));
  if (!error) remember(user, ids);
  return ids;
}
function savedIds(user: string) {
  if (cache?.user !== user) cache = { user, ids: load(user) };
  return cache.ids;
}

export function SaveButton({ roomId, withLabel, onChange }: { roomId: string; withLabel?: boolean; onChange?: (saved: boolean) => void }) {
  const user = useUser();
  const router = useRouter();
  const [on, setOn] = useState(false);
  useEffect(() => { if (user) savedIds(user.id).then((s) => setOn(s.has(roomId))); }, [user, roomId]);
  const toggle = async () => {
    if (!user) return router.push(`/login?redirect=${encodeURIComponent(`/rooms/${roomId}`)}`);
    const sb = createSupabaseBrowserClient();
    const { error } = on ? await sb.from('saved').delete().eq('room_id', roomId).eq('user_id', user.id) : await sb.from('saved').insert({ room_id: roomId });
    if (error) return;
    const ids = await savedIds(user.id);
    if (on) ids.delete(roomId); else ids.add(roomId);
    remember(user.id, ids);
    setOn(!on);
    onChange?.(!on);
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={on} aria-label={on ? 'Remove from saved' : 'Save room'} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-700 hover:border-blue-300">
      <Heart className={`h-4 w-4 ${on ? 'fill-rose-500 text-rose-500' : ''}`} />{withLabel && (on ? 'Saved' : 'Save')}
    </button>
  );
}
