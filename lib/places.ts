// Client-side access to the static "places" data (public/places) and the live supermarket lookup.
// The files in public/places are copied from Homeverb, built there from open government data.

export type PlaceKind = 'schools' | 'stations' | 'gps' | 'hospitals';

export type Place = {
  kind: PlaceKind | 'supermarkets';
  lat: number;
  lng: number;
  name: string;
  /** short second line, e.g. "Primary · Academy · 420 pupils" */
  detail: string;
  /** station type, school phase, etc. */
  sub?: string;
  link?: { label: string; href: string }[];
  /** internal page for this place, where there is one (schools) */
  href?: string;
};

type Index = { cell: number; kinds: Record<PlaceKind, string[]> };
let indexPromise: Promise<Index | null> | null = null;
const cellCache = new Map<string, Promise<any[][]>>();

function loadIndex(): Promise<Index | null> {
  if (!indexPromise) {
    indexPromise = fetch('/places/index.json')
      .then((r) => (r.ok ? (r.json() as Promise<Index>) : null))
      .catch(() => null);
  }
  return indexPromise;
}

async function loadCell(kind: PlaceKind, key: string): Promise<any[][]> {
  const id = `${kind}/${key}`;
  if (!cellCache.has(id)) {
    cellCache.set(
      id,
      fetch(`/places/${id}.json`)
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
    );
  }
  return cellCache.get(id)!;
}

function toPlace(kind: PlaceKind, r: any[]): Place {
  const [lat, lng] = r;
  if (kind === 'schools') {
    const [, , name, phase, type, pupils, gender, ages] = r;
    return { kind, lat, lng, name, sub: phase, detail: [phase, type, pupils ? `${pupils} pupils` : '', gender ? `${gender} only` : '', ages ? `ages ${ages}` : ''].filter(Boolean).join(' · ') };
  }
  if (kind === 'stations') {
    const [, , name, type] = r;
    return { kind, lat, lng, name, sub: type, detail: type === 'rail' ? 'Rail station' : type === 'underground' ? 'Underground station' : 'Tram or metro stop' };
  }
  const [, , name, postcode] = r;
  return { kind, lat, lng, name, detail: postcode };
}

/** All places of one kind inside a bounding box. */
export async function placesInBounds(kind: PlaceKind, b: { south: number; west: number; north: number; east: number }): Promise<Place[]> {
  const idx = await loadIndex();
  if (!idx) return [];
  const c = idx.cell;
  const have = new Set(idx.kinds[kind]);
  const keys: string[] = [];
  for (let i = Math.floor(b.south / c); i <= Math.floor(b.north / c); i++)
    for (let j = Math.floor(b.west / c); j <= Math.floor(b.east / c); j++) if (have.has(`${i}_${j}`)) keys.push(`${i}_${j}`);
  const rows = (await Promise.all(keys.map((k) => loadCell(kind, k)))).flat();
  return rows.filter((r) => r[0] >= b.south && r[0] <= b.north && r[1] >= b.west && r[1] <= b.east).map((r) => toPlace(kind, r));
}

export function milesBetween(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** The nearest few places of a kind to a point (looks about 15 miles around). */
export async function nearestPlaces(kind: PlaceKind, lat: number, lng: number, n: number, maxMiles = 15, filter?: (p: Place) => boolean) {
  const dLat = maxMiles / 69;
  const dLng = maxMiles / (69 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const all = await placesInBounds(kind, { south: lat - dLat, north: lat + dLat, west: lng - dLng, east: lng + dLng });
  return all
    .filter((p) => !filter || filter(p))
    .map((p) => ({ place: p, miles: milesBetween(lat, lng, p.lat, p.lng) }))
    .filter((x) => x.miles <= maxMiles)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, n);
}

/** Rough walking time: straight-line distance plus a detour allowance, at about 3 mph. */
export function walkMinutes(miles: number) {
  return Math.max(1, Math.round((miles * 1.3 * 60) / 3));
}

// ---------- supermarkets (OpenStreetMap via Overpass, live, best effort) ----------
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const shopCache = new Map<string, Promise<Place[]>>();

export function supermarketsInBounds(b: { south: number; west: number; north: number; east: number }, signal?: AbortSignal): Promise<Place[]> {
  const r = (n: number) => Math.round(n * 100) / 100;
  const box = { s: r(b.south - 0.005), w: r(b.west - 0.005), n: r(b.north + 0.005), e: r(b.east + 0.005) };
  const key = `${box.s},${box.w},${box.n},${box.e}`;
  if (!shopCache.has(key)) {
    const query = `[out:json][timeout:12];nwr["shop"="supermarket"](${box.s},${box.w},${box.n},${box.e});out center 150;`;
    const run = async (): Promise<Place[]> => {
      for (const url of OVERPASS) {
        try {
          const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: query }), signal });
          if (!res.ok) continue;
          const j: any = await res.json();
          return (j.elements || [])
            .map((e: any) => {
              const lat = e.lat ?? e.center?.lat;
              const lng = e.lon ?? e.center?.lon;
              if (lat == null || lng == null) return null;
              const t = e.tags || {};
              const name = t.name || t.brand || 'Supermarket';
              const addr = [t['addr:street'], t['addr:city']].filter(Boolean).join(', ');
              return { kind: 'supermarkets', lat, lng, name, detail: addr || 'Supermarket' } as Place;
            })
            .filter(Boolean) as Place[];
        } catch (err: any) {
          if (err?.name === 'AbortError') throw err;
        }
      }
      throw new Error('shops unavailable');
    };
    const p = run();
    shopCache.set(key, p);
    p.catch(() => shopCache.delete(key));
  }
  return shopCache.get(key)!;
}
