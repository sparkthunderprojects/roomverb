'use client';
/** The search bar pinned under the site header: place with suggestions, distance, rent, room type and all other filters. */
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { FilterPanel } from '@/components/search/filter-panel';
import { parseSentence } from '@/lib/nl';
import { ROOM_TYPE, money, weekly } from '@/lib/rooms';

const RADIUS = ['1', '2', '3', '5', '10', '15', '20', '30', '40'];
const MONTHLY = [300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 2500];
const WEEKLY = [70, 100, 125, 150, 175, 200, 250, 300, 350, 400, 500];
const selectCls = 'h-10 cursor-pointer appearance-none rounded-md bg-transparent pl-3 pr-7 text-sm font-semibold text-white outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/60 [&>option]:text-slate-900';

function Sel({ label, value, onChange, children, className = '' }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={selectCls}>{children}</select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-300" />
    </div>
  );
}

type Suggestion = { label: string; sub: string; value: string; lat?: number; lng?: number };

export function SearchBar({ query, total, facets, go, pinned = true }: {
  query: string; total: number; facets: [number, string][];
  /** merge changes into the search; `replace` starts a fresh one */
  go: (changes: Record<string, string>, replace?: boolean) => void; pinned?: boolean;
}) {
  const sp = new URLSearchParams(query);
  const get = (k: string) => sp.get(k) || '';
  const isWeekly = get('per') === 'pw';
  const prices = isWeekly ? WEEKLY : MONTHLY;
  const min = get('min'), max = get('max'), type = get('type');
  const where = get('q');

  // how many rooms each choice would give, keeping every other filter as it is
  const perMonth = (v: number) => (isWeekly ? (v * 52) / 12 : v);
  const inType = (t: string) => !type || t === type || (type === 'double' && t === 'ensuite');
  const count = (lo: number, hi: number) => facets.filter(([rent, t]) => inType(t) && (!lo || rent >= Math.floor(perMonth(lo))) && (!hi || rent <= Math.round(perMonth(hi)))).length;
  const typeCount = (t: string) => facets.filter(([rent, x]) => (x === t || (t === 'double' && x === 'ensuite')) && (!Number(min) || rent >= Math.floor(perMonth(Number(min)))) && (!Number(max) || rent <= Math.round(perMonth(Number(max))))).length;
  const price = (p: number) => `${money(p)}${isWeekly ? ' pw' : ''}`;

  const [loc, setLoc] = useState(where);
  useEffect(() => setLoc(where), [where]);
  const [sugs, setSugs] = useState<Suggestion[]>([]);
  const [sugOpen, setSugOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const form = useRef<HTMLFormElement>(null);

  // suggestions come straight from postcodes.io in the browser: no database calls
  useEffect(() => {
    const q = loc.trim();
    if (!sugOpen || q.length < 2 || q === where || q.split(/\s+/).length > 3 || /^\d+$/.test(q)) { setSugs([]); return; }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        if (/^[A-Za-z]{1,2}\d/.test(q)) {
          const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(q.replace(/\s+/g, '').toUpperCase())}/autocomplete?limit=6`, { signal: ctl.signal });
          const j: any = await r.json();
          setSugs(((j.result || []) as string[]).map((pc) => ({ label: pc, sub: 'Postcode', value: pc })));
        } else {
          const r = await fetch(`https://api.postcodes.io/places?q=${encodeURIComponent(q)}&limit=12`, { signal: ctl.signal });
          const j: any = await r.json();
          const rank: Record<string, number> = { City: 0, Town: 1, 'Suburban Area': 2, Village: 3 };
          const seen = new Set<string>();
          const out: Suggestion[] = [];
          for (const x of (j.result || []).filter((x: any) => x.local_type in rank).sort((a: any, b: any) => rank[a.local_type] - rank[b.local_type])) {
            const area = String(x.county_unitary || x.region || '').split(' - ')[0].replace(/^None$/, '') || x.region || '';
            const key = `${x.name_1}|${area}`.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            out.push({ label: x.name_1, sub: [x.local_type, area].filter(Boolean).join(' · '), value: x.name_1, lat: x.latitude, lng: x.longitude });
            if (out.length >= 6) break;
          }
          setSugs(out);
        }
        setActive(-1);
      } catch { /* aborted or offline */ }
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [loc, sugOpen, where]);

  useEffect(() => {
    if (!sugOpen) return;
    const onDown = (e: MouseEvent) => { if (form.current && !form.current.contains(e.target as Node)) setSugOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [sugOpen]);

  const place = (value: string, lat?: number, lng?: number) => go({ q: value, lat: lat ? lat.toFixed(4) : '', lng: lng ? lng.toFixed(4) : '', poly: '', uni: '', nl: '' });
  const pick = (x: Suggestion) => { setLoc(x.value); setSugOpen(false); setSugs([]); place(x.value, x.lat, x.lng); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sugOpen && active >= 0 && sugs[active]) return pick(sugs[active]);
    setSugOpen(false);
    const sentence = parseSentence(loc);
    if (sentence) return go({ ...sentence.params, nl: loc.trim().slice(0, 200) }, true);
    place(loc.trim());
  };

  const divider = <span aria-hidden className="mx-1 hidden h-6 w-px bg-white/20 md:block" />;
  return (
    <div className={`${pinned ? 'sticky top-[4.5rem]' : 'relative'} z-30 bg-[#001a45] shadow-md`}>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-1 px-3 py-2 sm:px-6 lg:px-8">
        <form ref={form} onSubmit={submit} className="relative flex min-w-0 flex-1 basis-56 items-center md:max-w-[23rem] md:flex-none">
          <div className="relative flex h-10 w-full items-center rounded-md bg-white">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              value={loc}
              onChange={(e) => { setLoc(e.target.value); setSugOpen(true); }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' && sugs.length) { e.preventDefault(); setActive((a) => (a + 1) % sugs.length); }
                else if (e.key === 'ArrowUp' && sugs.length) { e.preventDefault(); setActive((a) => (a <= 0 ? sugs.length - 1 : a - 1)); }
                else if (e.key === 'Escape') setSugOpen(false);
              }}
              role="combobox" aria-expanded={sugOpen && sugs.length > 0} aria-autocomplete="list" autoComplete="off" enterKeyHint="search"
              placeholder={get('poly') ? 'Drawn area on map' : get('uni') ? `Near ${get('uni')} university` : 'Town, postcode or describe it'}
              aria-label="Town, postcode, ad reference or a description of the room"
              className="h-full w-full rounded-md bg-transparent pl-9 pr-8 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-[#007cf0]"
            />
            {loc && <button type="button" aria-label="Clear location" onClick={() => { setLoc(''); go({ q: '', radius: '', lat: '', lng: '', poly: '', uni: '', nl: '' }); }} className="absolute right-2 rounded p-1 text-slate-500 hover:text-slate-900"><X className="h-4 w-4" /></button>}
          </div>
          {sugOpen && sugs.length > 0 && (
            <ul role="listbox" className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-xl">
              {sugs.map((x, i) => (
                <li key={`${x.label}-${x.sub}`} role="option" aria-selected={i === active}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(x)} onMouseEnter={() => setActive(i)} className={`flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left text-sm ${i === active ? 'bg-blue-50' : ''}`}>
                    <span className="font-medium text-slate-900">{x.label}</span><span className="truncate text-xs text-slate-500">{x.sub}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        <Sel label="Search radius" value={get('radius')} onChange={(v) => go({ radius: v, poly: '' })} className="hidden md:block">
          <option value="">This area only</option>
          {RADIUS.map((r) => <option key={r} value={r}>+ {r} {r === '1' ? 'mile' : 'miles'}</option>)}
        </Sel>
        {divider}
        <div className="hidden items-center md:flex">
          <Sel label="Minimum rent" value={min} onChange={(v) => go({ min: v })}>
            <option value="">Min rent</option>
            {prices.filter((p) => !max || p < Number(max)).map((p) => <option key={p} value={p}>{price(p)} ({count(p, Number(max))})</option>)}
          </Sel>
          <span className="text-sm text-blue-200">to</span>
          <Sel label="Maximum rent" value={max} onChange={(v) => go({ max: v })}>
            <option value="">Max rent</option>
            {prices.filter((p) => !min || p > Number(min)).map((p) => <option key={p} value={p}>{price(p)} ({count(Number(min), p)})</option>)}
          </Sel>
          <Sel label="Rent period" value={get('per')} onChange={(v) => go({ per: v, min: '', max: '' })}>
            <option value="">a month</option>
            <option value="pw">a week</option>
          </Sel>
        </div>
        {divider}
        <Sel label="Room type" value={type} onChange={(v) => go({ type: v })} className="hidden md:block">
          <option value="">Any room</option>
          {Object.entries(ROOM_TYPE).map(([v, l]) => <option key={v} value={v}>{l} ({typeCount(v)})</option>)}
        </Sel>
        {divider}
        <FilterPanel query={query} total={total} onApply={(c) => go(c)} triggerClassName="inline-flex h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/60" />
      </div>
      {/* phones get the rent and room type in the filter row */}
      <div className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden">
        <Sel label="Maximum rent" value={max} onChange={(v) => go({ max: v })}>
          <option value="">Max rent</option>
          {prices.map((p) => <option key={p} value={p}>{price(p)}</option>)}
        </Sel>
        <Sel label="Room type" value={type} onChange={(v) => go({ type: v })}>
          <option value="">Any room</option>
          {Object.entries(ROOM_TYPE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Sel>
        <Sel label="Search radius" value={get('radius')} onChange={(v) => go({ radius: v, poly: '' })}>
          <option value="">This area</option>
          {RADIUS.map((r) => <option key={r} value={r}>+ {r} miles</option>)}
        </Sel>
      </div>
    </div>
  );
}
