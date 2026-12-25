'use client';
/** Searches are kept in the browser, so saving and checking them never touches the database. */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import { btnQuiet, card } from '@/components/ui';

type Saved = { name: string; query: string; seen: string };
const KEY = 'rv-searches';
const read = (): Saved[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const write = (list: Saved[]) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 10))); } catch {} };

export function SaveSearch({ query, name }: { query: string; name: string }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => { setSaved(read().some((s) => s.query === query)); }, [query]);
  const save = () => { write([{ name, query, seen: new Date().toISOString() }, ...read().filter((s) => s.query !== query)]); setSaved(true); };
  return <button type="button" onClick={save} disabled={saved} className={btnQuiet}><Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />{saved ? 'Search saved' : 'Save this search'}</button>;
}

export function SavedSearches() {
  const [list, setList] = useState<Saved[]>([]);
  const [fresh, setFresh] = useState<Record<string, number>>({});
  useEffect(() => {
    const all = read();
    setList(all);
    all.forEach((s) => fetch(`/api/new-rooms?since=${encodeURIComponent(s.seen)}&${s.query}`)
      .then((r) => r.json()).then((j: any) => setFresh((f) => ({ ...f, [s.query]: j.count || 0 }))).catch(() => {}));
  }, []);
  const remove = (query: string) => { const next = list.filter((s) => s.query !== query); write(next); setList(next); };
  const seen = (query: string) => write(read().map((s) => (s.query === query ? { ...s, seen: new Date().toISOString() } : s)));
  if (!list.length) return null;
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-lg font-bold text-[#001f52]">Saved searches</h2>
      <ul className={`${card} divide-y divide-slate-100`}>
        {list.map((s) => (
          <li key={s.query} className="flex items-center gap-3 px-4 py-3">
            <Link href={`/rooms?${s.query}`} onClick={() => seen(s.query)} className="min-w-0 flex-1 truncate font-semibold text-blue-700 hover:underline">{s.name}</Link>
            {fresh[s.query] > 0 && <span className="rounded-full bg-[#007cf0] px-2 py-0.5 text-xs font-bold text-white">{fresh[s.query]} new</span>}
            <button type="button" onClick={() => remove(s.query)} aria-label={`Delete saved search ${s.name}`} className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500">Saved on this device.</p>
    </section>
  );
}
