'use client';
/** The room search results: list, grid, map and list, or full map. */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Columns2, Home, LayoutGrid, List, Map as MapIcon, SearchX, X } from 'lucide-react';
import { SearchBar } from '@/components/search/search-bar';
import { CompactCard, ListCard } from '@/components/search/cards';
import { QuickView } from '@/components/search/quick-view';
import { CompareBar, useCompare } from '@/components/search/compare';
import { BudgetControl } from '@/components/search/budget';
import { SaveSearch } from '@/components/saved-searches';
import { formatPoly, parsePoly } from '@/lib/geo';
import { parseSentence } from '@/lib/nl';
import type { PublicRoom } from '@/lib/data';

const RoomMap = dynamic(() => import('@/components/search/room-map'), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-slate-200" /> });

type View = 'list' | 'grid' | 'split' | 'map';
const PAGE = 20;
const SPLIT_MAX = 100;
const VIEW_KEY = 'rv-view';
const VIEWS: [View, string, typeof List][] = [['list', 'List', List], ['grid', 'Grid', LayoutGrid], ['split', 'Map + list', Columns2], ['map', 'Full map', MapIcon]];
const SORTS: [string, string][] = [['', 'Newest first'], ['low', 'Lowest rent'], ['high', 'Highest rent'], ['soon', 'Available soonest']];

export function SearchExperience({ rooms, total, facets, areas, query, heading, townSlug, footer }: {
  rooms: PublicRoom[]; total: number; facets: [number, string][]; areas: [string, number][];
  /** the search as it would appear in the address bar */
  query: string; heading: string; townSlug?: string; footer: React.ReactNode;
}) {
  const router = useRouter();
  const [view, setView] = useState<View>('list');
  const [pane, setPane] = useState<'list' | 'map'>('list');
  const [hovered, setHovered] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [quickId, setQuickId] = useState<string | null>(null);
  const comparing = useCompare().length > 0;
  const sp = new URLSearchParams(query);
  const weeklyMode = sp.get('per') === 'pw';

  useEffect(() => { try { const v = sessionStorage.getItem(VIEW_KEY) as View | null; if (v && VIEWS.some(([id]) => id === v)) setView(v); } catch {} }, []);
  const changeView = (v: View) => { setView(v); setPane('list'); try { sessionStorage.setItem(VIEW_KEY, v); } catch {} window.scrollTo(0, 0); };
  useEffect(() => { setPage(1); }, [query]);
  useEffect(() => {
    document.body.style.overflow = view === 'map' ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [view]);

  const go = (changes: Record<string, string>, replace = false) => {
    const p = new URLSearchParams(replace ? '' : query);
    // the "you searched" line only belongs to the sentence it came from
    p.delete('nl');
    for (const [k, v] of Object.entries(changes)) { if (v) p.set(k, v); else p.delete(k); }
    p.delete('page');
    const qs = p.toString();
    router.push(`/rooms${qs ? `?${qs}` : ''}`, { scroll: false } as any);
  };

  const polyKey = sp.get('poly') || '';
  const polygon = useMemo(() => parsePoly(polyKey), [polyKey]);
  const onPolygon = (pts: [number, number][] | null) => {
    if (pts && pts.length >= 3) go({ poly: formatPoly(pts.slice(0, 60)), q: '', radius: '', lat: '', lng: '', uni: '' });
    else go({ poly: '' });
  };

  const map = <RoomMap properties={rooms} highlightedId={hovered} onHover={setHovered} areaPolygon={polygon} onPolygon={onPolygon} />;
  const pages = Math.max(1, Math.ceil(rooms.length / PAGE));
  const shown = rooms.slice((page - 1) * PAGE, page * PAGE);
  const count = `${total.toLocaleString()} ${total === 1 ? 'room' : 'rooms'}`;

  const sortSelect = (
    <select aria-label="Sort by" value={sp.get('sort') || ''} onChange={(e) => go({ sort: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-[#007cf0]">
      {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {query && <SaveSearch query={query} name={[heading, sp.get('max') && `up to £${sp.get('max')}`].filter(Boolean).join(', ')} />}
        <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">{count}</span> found</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
          {VIEWS.map(([v, l, Icon]) => (
            <button key={v} type="button" onClick={() => changeView(v)} aria-label={l} aria-pressed={view === v} className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium ${view === v ? 'bg-[#001f52] text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              <Icon className="h-4 w-4" /><span className="hidden sm:inline">{l}</span>
            </button>
          ))}
        </div>
        <BudgetControl />
        {sortSelect}
      </div>
    </div>
  );

  const nl = sp.get('nl');
  const chips = nl ? parseSentence(nl)?.chips || [] : [];
  const radius = sp.get('radius') || (sp.get('uni') ? '3' : '');
  const notices = (
    <>
      {nl && <p className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-900"><span className="font-semibold">You searched:</span> “{nl}”{chips.length ? <> and we set: {chips.join(' · ')}.</> : null} Change any filter to refine.</p>}
      {polygon && <p className="mt-2 text-xs text-violet-800">Showing rooms inside the area you drew on the map. <button type="button" onClick={() => onPolygon(null)} className="font-semibold underline">Clear area</button></p>}
      {!polygon && radius && (sp.get('q') || sp.get('uni')) && <p className="mt-2 text-xs text-slate-500">Showing rooms within {radius} miles of {sp.get('uni') ? `${sp.get('uni')} university` : sp.get('q')}.</p>}
      {total > rooms.length && <p className="mt-2 text-xs text-amber-700">Showing the first {rooms.length} rooms. Narrow your search to see the rest.</p>}
    </>
  );

  const empty = (
    <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-4 py-16 text-center">
      <SearchX className="mb-3 h-12 w-12 text-slate-300" />
      <h2 className="text-lg font-bold text-slate-900">No rooms match yet</h2>
      <p className="mt-1 max-w-sm text-sm text-slate-500">Try a wider distance or fewer filters, or post a room wanted ad so landlords and flatmates can contact you.</p>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => go({}, true)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Clear all filters</button>
        <Link href="/post/wanted" className="rounded-lg bg-[#001f52] px-4 py-2 text-sm font-semibold text-white">Post a wanted ad</Link>
      </div>
    </div>
  );

  const overlays = (
    <>
      <QuickView rooms={rooms} openId={quickId} weeklyMode={weeklyMode} onChange={setQuickId} />
      <CompareBar />
    </>
  );

  if (view === 'map') {
    return (
      <>
        <div className={`fixed inset-0 z-[1200] flex flex-col bg-white ${comparing ? 'pb-[4.25rem]' : ''}`}>
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 shadow-sm">
            <button type="button" onClick={() => changeView('list')} aria-label="Close map" className="rounded-full p-2 text-slate-700 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            <p className="mr-2 text-sm font-bold text-slate-900">{count}</p>
            {sortSelect}
            <button type="button" onClick={() => changeView('split')} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"><Columns2 className="h-4 w-4" />Map + list</button>
          </div>
          <SearchBar query={query} total={total} facets={facets} go={go} pinned={false} />
          <div className="relative isolate min-h-0 flex-1">{map}</div>
        </div>
        {overlays}
      </>
    );
  }

  if (view === 'split') {
    return (
      <>
        <div className={`flex h-[calc(100dvh-4.5rem)] flex-col ${comparing ? 'pb-[4.25rem]' : ''}`}>
          <SearchBar query={query} total={total} facets={facets} go={go} pinned={false} />
          <div className="border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4">
            <h1 className="mb-2 text-lg font-bold tracking-tight text-[#001f52]">{heading}</h1>
            {toolbar}
            {notices}
          </div>
          <div className="flex min-h-0 flex-1">
            <div className={`${pane === 'map' ? 'hidden' : 'block'} w-full overflow-y-auto bg-slate-50 p-3 lg:block lg:w-[44%] lg:max-w-[720px] lg:shrink-0 xl:w-[40%]`}>
              {rooms.length === 0 ? empty : (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
                    {rooms.slice(0, SPLIT_MAX).map((r) => <CompactCard key={r.id} room={r} weeklyMode={weeklyMode} highlighted={hovered === r.id} onHover={setHovered} onQuickView={setQuickId} />)}
                  </div>
                  {rooms.length > SPLIT_MAX && <p className="py-3 text-center text-xs text-slate-500">The list shows {SPLIT_MAX}; the map shows them all.</p>}
                </>
              )}
            </div>
            <div className={`${pane === 'map' ? 'block' : 'hidden'} relative isolate min-w-0 flex-1 lg:block`}>{map}</div>
          </div>
          <button type="button" onClick={() => setPane(pane === 'list' ? 'map' : 'list')} className={`fixed left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#001f52] px-5 py-3 text-sm font-semibold text-white shadow-xl lg:hidden ${comparing ? 'bottom-20' : 'bottom-6'}`}>{pane === 'list' ? 'Show map' : 'Show list'}</button>
        </div>
        {overlays}
      </>
    );
  }

  const pager = pages > 1 && (
    <nav aria-label="Pages" className="mt-8 flex flex-wrap items-center justify-center gap-1">
      {[['Previous', page - 1] as const].map(([l, n]) => <button key={l} type="button" disabled={n < 1} onClick={() => { setPage(n); window.scrollTo(0, 0); }} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">{l}</button>)}
      {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2).map((n) => (
        <button key={n} type="button" aria-current={n === page ? 'page' : undefined} onClick={() => { setPage(n); window.scrollTo(0, 0); }} className={`h-9 min-w-[2.25rem] rounded-lg px-2 text-sm font-medium ${n === page ? 'bg-[#001f52] text-white' : 'border border-slate-200 bg-white text-slate-700'}`}>{n}</button>
      ))}
      <button type="button" disabled={page >= pages} onClick={() => { setPage(page + 1); window.scrollTo(0, 0); }} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Next</button>
    </nav>
  );

  const quick: [string, Record<string, string>][] = [
    ['Bills included', { bills: '1' }], ['En-suite rooms', { type: 'ensuite' }], ['Double rooms', { type: 'double' }], ['Under £600 a month', { max: '600' }],
    ['Pets considered', { pets: '1' }], ['Couples welcome', { couples: '1' }], ['With parking', { parking: '1' }], ['Short term', { short: '1' }], ['No agents', { by: 'private' }],
  ];
  const withQuick = (extra: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const k of ['q', 'radius', 'lat', 'lng', 'uni']) if (sp.get(k)) p.set(k, sp.get(k)!);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    return `/rooms?${p}`;
  };
  const side = 'rounded-xl border border-slate-200 bg-white p-4';

  return (
    <>
      <SearchBar query={query} total={total} facets={facets} go={go} />
      <div className="bg-[#001f52] pb-32 pt-5">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-blue-200">
            <Link href="/" aria-label="Home" className="hover:text-white"><Home className="h-3.5 w-3.5" /></Link>
            <ChevronRight className="h-3 w-3" />
            {townSlug ? <><Link href="/rooms" className="hover:text-white">Rooms</Link><ChevronRight className="h-3 w-3" /></> : null}
            <span>{heading}</span>
          </nav>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white">{heading}</h1>
          <p className="mt-1 text-sm text-blue-200">{count} found</p>
        </div>
      </div>
      <main className={`relative mx-auto -mt-28 w-full max-w-[1440px] flex-1 px-4 pb-10 sm:px-6 lg:px-8 ${comparing ? 'pb-28' : ''}`}>
        <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">{toolbar}{notices}</div>
        {view === 'grid' ? (
          rooms.length === 0 ? empty : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{shown.map((r) => <CompactCard key={r.id} room={r} weeklyMode={weeklyMode} onQuickView={setQuickId} />)}</div>
              {pager}
            </>
          )
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div>
              {rooms.length === 0 ? empty : (
                <>
                  <div className="flex flex-col gap-4">{shown.map((r) => <ListCard key={r.id} room={r} weeklyMode={weeklyMode} onQuickView={setQuickId} />)}</div>
                  {pager}
                </>
              )}
            </div>
            <aside className="space-y-4">
              <button type="button" onClick={() => changeView('split')} className="group relative block h-32 w-full overflow-hidden rounded-xl border border-slate-200 bg-[linear-gradient(135deg,#dbeafe,#eff6ff_45%,#bfdbfe)]">
                <span className="absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-[#001f52] px-4 py-2 text-sm font-bold text-white shadow-lg group-hover:bg-[#007cf0]"><MapIcon className="h-4 w-4" />Show on map</span>
              </button>
              <div className={side}>
                <h2 className="font-semibold text-slate-900">Looking for a room?</h2>
                <p className="mt-1 text-sm text-slate-500">Post a wanted ad and let landlords and flatmates come to you.</p>
                <Link href="/post/wanted" className="mt-3 block rounded-lg bg-[#001f52] px-3 py-2 text-center text-sm font-semibold text-white">Post a wanted ad</Link>
              </div>
              <div className={side}>
                <h2 className="font-semibold text-slate-900">Quick searches</h2>
                <ul className="mt-2 space-y-1.5 text-sm text-blue-700">{quick.map(([l, q]) => <li key={l}><Link className="hover:underline" href={withQuick(q)}>{l}</Link></li>)}</ul>
              </div>
              {areas.length > 0 && (
                <div className={side}>
                  <h2 className="font-semibold text-slate-900">Popular towns</h2>
                  <ul className="mt-2 flex flex-wrap gap-1.5">{areas.map(([t, n]) => <li key={t}><Link href={`/rooms?q=${encodeURIComponent(t)}`} className="inline-block rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:border-blue-300 hover:bg-blue-50">{t} <span className="text-slate-400">{n}</span></Link></li>)}</ul>
                </div>
              )}
            </aside>
          </div>
        )}
      </main>
      {footer}
      {overlays}
    </>
  );
}
