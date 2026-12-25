import { OUTCODE_RE, POSTCODE_RE, slugTown } from '@/lib/rooms';
import { liveRooms, type PublicRoom } from '@/lib/data';

export type Params = Record<string, string | string[] | undefined>;
export const one = (p: Params, k: string) => { const v = p[k]; return (Array.isArray(v) ? v[0] : v)?.trim() || ''; };
export const PAGE_SIZE = 20;
export const FLAGS = [
  ['bills', 'bills_included', 'Bills included'],
  ['couples', 'couples_ok', 'Couples welcome'],
  ['pets', 'pets_considered', 'Pets considered'],
  ['smoking', 'smoking_ok', 'Smoking allowed'],
  ['parking', 'parking', 'Parking'],
  ['garden', 'garden', 'Garden or terrace'],
] as const;

/** Latitude and longitude for a town or postcode district, from postcodes.io (cached for a day). */
async function locate(q: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const up = q.toUpperCase().replace(/\s+/g, ' ');
    const pc = up.match(POSTCODE_RE);
    const url = pc || OUTCODE_RE.test(up)
      ? `https://api.postcodes.io/outcodes/${encodeURIComponent(pc ? pc[1] : up)}`
      : `https://api.postcodes.io/places?limit=1&q=${encodeURIComponent(q.toLowerCase())}`;
    const j: any = await (await fetch(url, { next: { revalidate: 86400 } } as RequestInit)).json();
    const r = Array.isArray(j.result) ? j.result[0] : j.result;
    return r?.latitude != null ? { lat: r.latitude, lng: r.longitude } : null;
  } catch { return null; }
}

function miles(a: { lat: number; lng: number }, lat: number, lng: number) {
  const rad = Math.PI / 180;
  const h = Math.sin(((lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(lat * rad) * Math.sin(((lng - a.lng) * rad) / 2) ** 2;
  return 7918 * Math.asin(Math.sqrt(h));
}

export function paginate(list: PublicRoom[], p: Params) {
  const page = Math.max(1, Math.min(500, Math.floor(Number(one(p, 'page')) || 1)));
  return { rooms: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: list.length, page, failed: false };
}

export async function searchRooms(p: Params) {
  const data = await liveRooms();
  if (!data) return { rooms: [] as PublicRoom[], total: 0, page: 1, failed: true };
  let list = data;

  const where = one(p, 'q').slice(0, 60);
  const radius = Math.min(Number(one(p, 'radius')) || 0, 30);
  if (where) {
    const at = radius > 0 ? await locate(where) : null;
    const up = where.toUpperCase().replace(/\s+/g, ' ');
    const pc = up.match(POSTCODE_RE);
    if (at) list = list.filter((r) => r.latitude != null && r.longitude != null && miles(at, r.latitude, r.longitude) <= radius);
    else if (pc || OUTCODE_RE.test(up)) list = list.filter((r) => r.outcode === (pc ? pc[1] : up));
    else list = list.filter((r) => slugTown(r.town).startsWith(slugTown(where)));
  }
  const max = Number(one(p, 'max'));
  const min = Number(one(p, 'min'));
  const type = one(p, 'type');
  const by = one(p, 'by');
  const from = one(p, 'from');
  list = list.filter((r) =>
    (!(max > 0) || r.rent_pcm <= max) &&
    (!(min > 0) || r.rent_pcm >= min) &&
    (!type || r.room_type === type) &&
    (!by || r.advertiser_type === by) &&
    (!from || r.available_from <= from) &&
    FLAGS.every(([key, col]) => one(p, key) !== '1' || r[col]));

  // the snapshot is already newest first
  const sort = one(p, 'sort');
  if (sort === 'low' || sort === 'high') list = [...list].sort((a, b) => (sort === 'low' ? a.rent_pcm - b.rent_pcm : b.rent_pcm - a.rent_pcm));
  return paginate(list, p);
}
