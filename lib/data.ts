/**
 * Every public page reads from two snapshots: all live rooms and all live "room wanted" ads.
 * The queries never change, so lib/supabase/public.ts answers them from memory, Cloudflare's edge cache or R2.
 * Supabase is only read again after an advert changes. Searching and filtering happen here, not in the database.
 */
import { createPublicClient } from '@/lib/supabase/public';
import type { Room, Wanted } from '@/lib/rooms';

export type PublicRoom = Room & { room_images: { url: string; position: number }[]; profiles: { display_name: string } | null };
export type PublicWanted = Wanted & { profiles: { display_name: string } | null };

const BATCH = 1000; // the most rows one request returns

async function all<T>(table: 'rooms' | 'wanted', columns: string): Promise<T[] | null> {
  const out: T[] = [];
  for (let from = 0; from < 20 * BATCH; from += BATCH) {
    const { data, error } = await createPublicClient().from(table).select(columns).eq('status', 'live').order('created_at', { ascending: false }).range(from, from + BATCH - 1);
    if (error) return null;
    out.push(...((data || []) as T[]));
    if (!data || data.length < BATCH) break;
  }
  return out;
}

export const liveRooms = () => all<PublicRoom>('rooms', '*, room_images(url, position), profiles(display_name)');
export const liveWanted = () => all<PublicWanted>('wanted', '*, profiles(display_name)');
