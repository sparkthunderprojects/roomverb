import { OUTCODE_RE, POSTCODE_RE, UNIVERSITIES, slugTown } from '@/lib/rooms';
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
  ['living', 'living_room', 'Shared living room'],
  ['access', 'disabled_access', 'Disabled access'],
  ['veg', 'vegetarian_preferred', 'Vegetarian or vegan home'],
  ['short', 'short_term', 'Short term lets'],
] as const;
/** Checkbox filters that are worked out rather than stored as a yes/no column. */
export const EXTRA_FLAGS = [['photos', 'With photos only'], ['lowdeposit', 'No or low deposit (a week’s rent or less)']] as const;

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
  return paginate(await filterRooms(data, p), p);
}

export async function filterRooms(data: PublicRoom[], p: Params) {
  let list = data;
  const uni = UNIVERSITIES.find(([name]) => name === one(p, 'uni'));
  const where = uni ? uni[1] : one(p, 'q').slice(0, 60);
  const radius = Math.min(Number(one(p, 'radius')) || (uni ? 3 : 0), 40);
  // a 6 digit number is an advert reference
  if (!uni && /^\d{6,}$/.test(where)) return list.filter((r) => String(r.ref) === where);
  if (where) {
    const at = radius > 0 ? await locate(where) : null;
    const up = where.toUpperCase().replace(/\s+/g, ' ');
    const pc = up.match(POSTCODE_RE);
    if (at) list = list.filter((r) => r.latitude != null && r.longitude != null && miles(at, r.latitude, r.longitude) <= radius);
    else if (pc || OUTCODE_RE.test(up)) list = list.filter((r) => r.outcode === (pc ? pc[1] : up));
    else list = list.filter((r) => slugTown(r.town).startsWith(slugTown(where)));
  }
  const n = (k: string) => { const v = Number(one(p, k)); return v > 0 ? v : 0; };
  const perMonth = (v: number) => (one(p, 'per') === 'pw' ? (v * 52) / 12 : v);
  const max = perMonth(n('max')), min = perMonth(n('min'));
  const type = one(p, 'type'), by = one(p, 'by'), from = one(p, 'from'), who = one(p, 'for'), job = one(p, 'job');
  const furnished = one(p, 'furnished'), prop = one(p, 'prop'), days = one(p, 'days'), house = one(p, 'house'), housejob = one(p, 'housejob');
  const age = n('age'), stay = n('stay'), spare = n('rooms'), smin = n('smin'), smax = n('smax'), hmin = n('hmin'), hmax = n('hmax');
  const words = one(p, 'kw').slice(0, 80).toLowerCase().split(/\s+/).filter(Boolean);
  list = list.filter((r) => {
    const low = r.household_min_age ?? r.household_max_age, high = r.household_max_age ?? r.household_min_age;
    const text = words.length ? `${r.title} ${r.description}`.toLowerCase() : '';
    return (!max || r.rent_pcm <= Math.round(max)) &&
      (!min || r.rent_pcm >= Math.floor(min)) &&
      (!type || r.room_type === type || (type === 'double' && r.room_type === 'ensuite')) &&
      (!prop || r.property_type === prop) &&
      (!by || (by === 'private' ? r.advertiser_type !== 'agent' : by === 'not_live_in' ? r.advertiser_type !== 'live_in_landlord' : r.advertiser_type === by)) &&
      (!from || r.available_from <= from) &&
      (!who || (who === 'couple' ? r.couples_ok : r.preferred_gender === 'any' || r.preferred_gender === who)) &&
      (!job || r.preferred_occupation === 'any' || r.preferred_occupation === job) &&
      (!age || ((!r.min_age || age >= r.min_age) && (!r.max_age || age <= r.max_age))) &&
      (!furnished || r.furnished === (furnished === 'yes')) &&
      (!days || r.days_available === days) &&
      (!stay || ((!r.preferred_stay_months || stay >= r.preferred_stay_months) && (!r.max_stay_months || stay <= r.max_stay_months))) &&
      (!spare || r.rooms_available >= spare) &&
      (!house || r.household_gender === house) &&
      (!housejob || r.household_occupation === housejob) &&
      (!hmin || (high != null && high >= hmin)) &&
      (!hmax || (low != null && low <= hmax)) &&
      (!smin || (r.rooms_in_home ?? 0) >= smin) &&
      (!smax || (r.rooms_in_home != null && r.rooms_in_home <= smax)) &&
      words.every((w) => text.includes(w)) &&
      (one(p, 'photos') !== '1' || r.room_images.length > 0) &&
      (one(p, 'lowdeposit') !== '1' || (r.deposit != null && r.deposit <= Math.round((r.rent_pcm * 12) / 52))) &&
      FLAGS.every(([key, col]) => one(p, key) !== '1' || r[col]);
  });

  // the snapshot is already newest first
  const sort = one(p, 'sort');
  if (sort === 'low' || sort === 'high') list = [...list].sort((a, b) => (sort === 'low' ? a.rent_pcm - b.rent_pcm : b.rent_pcm - a.rent_pcm));
  if (sort === 'soon') list = [...list].sort((a, b) => a.available_from.localeCompare(b.available_from));
  return list;
}
