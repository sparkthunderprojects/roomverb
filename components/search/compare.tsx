'use client';
/** Compare up to four rooms. The choice is kept on this device; the comparison page has its own shareable address. */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Scale, Trash2, X } from 'lucide-react';

export type Picked = { id: string; title: string; image: string | null };
const KEY = 'rv-compare';
const EVENT = 'rv-compare-change';
export const MAX_COMPARE = 4;
const read = (): Picked[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const write = (list: Picked[]) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} window.dispatchEvent(new Event(EVENT)); };

export function useCompare() {
  const [list, setList] = useState<Picked[]>([]);
  useEffect(() => {
    const sync = () => setList(read());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync); };
  }, []);
  return list;
}

export function CompareButton({ room, className = '' }: { room: { id: string; title: string; cover_url: string | null }; className?: string }) {
  const list = useCompare();
  const on = list.some((x) => x.id === room.id);
  const full = !on && list.length >= MAX_COMPARE;
  const toggle = () => write(on ? read().filter((x) => x.id !== room.id) : [...read(), { id: room.id, title: room.title, image: room.cover_url }].slice(0, MAX_COMPARE));
  return (
    <button type="button" onClick={toggle} aria-pressed={on} disabled={full} title={full ? `You can compare ${MAX_COMPARE} rooms at once` : undefined}
      className={className || `inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-semibold disabled:opacity-40 ${on ? 'border-[#007cf0] bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'}`}>
      <Scale className="h-4 w-4" />{on ? 'Comparing' : 'Compare'}
    </button>
  );
}

export function CompareBar() {
  const list = useCompare();
  if (!list.length) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-[1250] border-t border-slate-200 bg-white shadow-2xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-3 py-2 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          <span className="shrink-0 text-sm font-semibold text-slate-900">Compare ({list.length}/{MAX_COMPARE})</span>
          {list.map((x) => (
            <span key={x.id} className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100" title={x.title}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {x.image && <img src={x.image} alt={x.title} className="h-full w-full object-cover" />}
              <button type="button" onClick={() => write(read().filter((y) => y.id !== x.id))} aria-label={`Remove ${x.title}`} className="absolute right-0 top-0 rounded-bl-lg bg-black/60 p-0.5 text-white"><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
        <button type="button" onClick={() => write([])} aria-label="Clear comparison" className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"><Trash2 className="h-4 w-4" /></button>
        <Link href={`/compare?ids=${list.map((x) => x.id).join(',')}`} className="rounded-lg bg-[#007cf0] px-4 py-2 text-sm font-bold text-white hover:bg-[#0069cc]">Compare now</Link>
      </div>
    </div>
  );
}
