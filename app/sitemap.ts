import type { MetadataRoute } from 'next';
import { liveRooms } from '@/lib/data';
import { SITE_URL } from '@/lib/site';
import { SAMPLE_OWNER, slugTown } from '@/lib/rooms';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rooms = ((await liveRooms()) || []).filter((r) => r.owner_id !== SAMPLE_OWNER);
  const towns = Array.from(new Set(rooms.map((r) => slugTown(r.town)))).filter((t) => t.length > 1);
  return [
    ...['', '/rooms', '/wanted', '/how-it-works', '/safety'].map((p) => ({ url: `${SITE_URL}${p}` })),
    ...towns.map((t) => ({ url: `${SITE_URL}/rooms-to-rent/${t}` })),
    ...rooms.map((r) => ({ url: `${SITE_URL}/rooms/${r.id}`, lastModified: r.created_at.slice(0, 10) })),
  ];
}
