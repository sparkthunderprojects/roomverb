'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { nearestPlaces, supermarketsInBounds, milesBetween, walkMinutes, type Place } from '@/lib/places';

type Row = { place: Place; miles: number };
type Data = {
  stations: Row[];
  gps: Row[];
  hospitals: Row[];
  shops: Row[] | null; // null = unavailable
};

function dist(miles: number) {
  const walk = miles <= 1.5 ? ` · about ${walkMinutes(miles)} min walk` : '';
  return `${miles < 0.1 ? '<0.1' : miles.toFixed(1)} mi${walk}`;
}

function Group({ title, rows, note }: { title: string; rows: Row[] | null; note?: string }) {
  if (rows === null) return null;
  if (!rows.length) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <ul className="mt-1.5 space-y-1.5">
        {rows.map(({ place, miles }) => (
          <li key={`${place.name}-${place.lat}-${place.lng}`} className="flex items-start justify-between gap-3 text-sm">
            <span className="min-w-0">
              {place.href ? (
                <Link href={place.href} className="block truncate font-medium text-blue-800 hover:underline">{place.name}</Link>
              ) : (
                <span className="block truncate text-slate-800">{place.name}</span>
              )}
              {place.detail && <span className="block truncate text-xs text-slate-500">{place.detail}</span>}
            </span>
            <span className="shrink-0 text-xs text-slate-600">{dist(miles)}</span>
          </li>
        ))}
      </ul>
      {note && <p className="mt-1 text-[11px] text-slate-500">{note}</p>}
    </div>
  );
}

/** Closest stations, schools, GPs, hospitals and supermarkets to a listing. Loaded in the browser from static open data. */
export function NearbyPlaces({ lat, lng, postcode }: { lat: number | null | undefined; lng: number | null | undefined; postcode?: string | null }) {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let la = lat ?? null;
      let ln = lng ?? null;
      if ((la == null || ln == null) && postcode) {
        try {
          const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(postcode.replace(/\s+/g, ''))}`);
          const j: any = await r.json();
          if (j?.result?.latitude != null) {
            la = j.result.latitude;
            ln = j.result.longitude;
          }
        } catch {
          /* fall through */
        }
      }
      if (la == null || ln == null) {
        if (!cancelled) setFailed(true);
        return;
      }
      const [stations, gps, hospitals] = await Promise.all([
        nearestPlaces('stations', la, ln, 3, 10),
        nearestPlaces('gps', la, ln, 2, 8),
        nearestPlaces('hospitals', la, ln, 1, 25),
      ]);
      if (cancelled) return;
      setData({ stations, gps, hospitals, shops: null });
      // supermarkets come from OpenStreetMap live, so they are best effort and arrive a little later
      const d = 0.02;
      supermarketsInBounds({ south: la - d, north: la + d, west: ln - d * 1.6, east: ln + d * 1.6 })
        .then((list) => {
          if (cancelled) return;
          const rows = list.map((p) => ({ place: p, miles: milesBetween(la!, ln!, p.lat, p.lng) })).sort((a, b) => a.miles - b.miles).slice(0, 3);
          setData((cur) => (cur ? { ...cur, shops: rows } : cur));
        })
        .catch(() => undefined);
    })().catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [lat, lng, postcode]);

  if (failed || !data) return null;
  const any = data.stations.length || data.gps.length || data.hospitals.length || data.shops?.length;
  if (!any) return null;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4" aria-label="Nearby">
      <h2 className="text-lg font-bold text-slate-900">Nearby</h2>
      <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
        <Group title="Stations" rows={data.stations} />
        <Group title="GP surgeries" rows={data.gps} />
        <Group title="Hospital" rows={data.hospitals} />
        <Group title="Supermarkets" rows={data.shops} />
      </div>
      <p className="mt-4 text-[11px] leading-snug text-slate-500">
        Straight-line distances from the area shown on the map, not the exact address. Walking times are estimates.
      </p>
    </section>
  );
}
