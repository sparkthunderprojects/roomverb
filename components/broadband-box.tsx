'use client';
/** Fixed-line broadband coverage for the council area around a room (Ofcom data published by ONS, a static file). */
import { useEffect, useState } from 'react';

type Row = [string, number | null, number | null, number | null];

export function BroadbandBox({ lat, lng }: { lat: number; lng: number }) {
  const [row, setRow] = useState<Row | null>(null);
  useEffect(() => {
    let off = false;
    Promise.all([
      fetch('/area/broadband.json').then((r) => (r.ok ? r.json() : null)),
      fetch(`https://api.postcodes.io/postcodes?lon=${lng}&lat=${lat}&limit=1&radius=2000`).then((r) => r.json()),
    ]).then(([all, pj]: any[]) => {
      const code = pj?.result?.[0]?.codes?.admin_district;
      if (!off && all && code && all[code]) setRow(all[code]);
    }).catch(() => {});
    return () => { off = true; };
  }, [lat, lng]);
  if (!row || row[1] == null) return null;
  const bars: [string, string, number | null][] = [['Superfast', '30 Mbit/s or more', row[1]], ['Ultrafast', '300 Mbit/s or more', row[2]], ['Gigabit', '1,000 Mbit/s', row[3]]];
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Broadband">
      <h2 className="text-lg font-bold text-[#001f52]">Broadband across {row[0]}</h2>
      <div className="mt-3 space-y-3">
        {bars.filter(([, , v]) => v != null).map(([name, hint, v]) => (
          <div key={name}>
            <div className="flex justify-between text-sm"><span>{name} <span className="text-xs text-slate-500">{hint}</span></span><span className="font-semibold">{v}%</span></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#007cf0]" style={{ width: `${Math.max(0, Math.min(100, v!))}%` }} /></div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-snug text-slate-500">Share of premises in the council area that can get each speed, Ofcom data for January 2026. It is not a guarantee for this home: check an exact address with <a href="https://checker.ofcom.org.uk/" target="_blank" rel="noopener noreferrer" className="underline">Ofcom&apos;s checker</a>.</p>
    </section>
  );
}
