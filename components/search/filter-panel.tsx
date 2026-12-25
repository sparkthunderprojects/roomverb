'use client';
/** Every filter in one slide-over panel. */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { field, btn, label } from '@/components/ui';
import { ADVERTISER, DAYS, HOUSEHOLD_GENDER, HOUSEHOLD_JOB, PROPERTY_TYPE, UNIVERSITIES } from '@/lib/rooms';

type Option = [string, string];
export const PANEL_FLAGS: Option[] = [
  ['bills', 'Bills included'], ['couples', 'Couples welcome'], ['pets', 'Pets considered'], ['smoking', 'Smoking allowed'], ['parking', 'Parking'],
  ['garden', 'Garden or terrace'], ['living', 'Shared living room'], ['access', 'Disabled access'], ['veg', 'Vegetarian or vegan home'],
  ['short', 'Short term lets'], ['photos', 'With photos only'], ['lowdeposit', 'No or low deposit (a week’s rent or less)'],
];
const NAMES = ['furnished', 'prop', 'rooms', 'by', 'for', 'age', 'job', 'uni', 'from', 'stay', 'days', 'house', 'housejob', 'hmin', 'hmax', 'smin', 'smax', 'kw', ...PANEL_FLAGS.map(([k]) => k)];

export function FilterPanel({ query, total, onApply, triggerClassName }: { query: string; total: number; onApply: (changes: Record<string, string>) => void; triggerClassName: string }) {
  const [open, setOpen] = useState(false);
  const sp = new URLSearchParams(query);
  const used = NAMES.filter((k) => sp.get(k)).length;
  useEffect(() => {
    if (!open) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = before; window.removeEventListener('keydown', onKey); };
  }, [open]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const changes: Record<string, string> = {};
    for (const k of NAMES) changes[k] = String(data.get(k) || '').trim();
    // a university search replaces the place search
    if (changes.uni && changes.uni !== sp.get('uni')) Object.assign(changes, { q: '', lat: '', lng: '', poly: '' });
    setOpen(false);
    onApply(changes);
  };

  const select = (name: string, text: string, any: string, options: Option[]) => (
    <label className="block"><span className={label}>{text}</span>
      <select name={name} defaultValue={sp.get(name) || ''} className={field}>
        <option value="">{any}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
  const number = (name: string, text: string, min: number, max: number) => (
    <label className="block"><span className={label}>{text}</span><input type="number" name={name} min={min} max={max} defaultValue={sp.get(name) || ''} className={field} /></label>
  );
  const group = (title: string, children: React.ReactNode) => (
    <fieldset className="border-t border-slate-100 pt-3"><legend className="pr-2 text-sm font-bold text-[#001f52]">{title}</legend><div className="grid grid-cols-2 gap-3">{children}</div></fieldset>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={triggerClassName}>
        <SlidersHorizontal className="h-4 w-4" />Filters{used > 0 && <span className="rounded-full bg-[#007cf0] px-1.5 text-xs font-bold text-white">{used}</span>}
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[1300] bg-slate-900/50" onClick={() => setOpen(false)}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Filters" className="ml-auto flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="text-lg font-bold text-[#001f52]">Filters</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="rounded-full p-2 text-slate-600 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {group('The room and home', <>
                {select('furnished', 'Furnishings', 'Either', [['yes', 'Furnished'], ['no', 'Unfurnished']])}
                {select('prop', 'Property', 'Any', Object.entries(PROPERTY_TYPE))}
                {select('rooms', 'Rooms needed', '1 room', [['2', '2 or more'], ['3', '3 or more']])}
                {select('by', 'Advertised by', 'Anyone', [...Object.entries(ADVERTISER), ['private', 'Private ads only (no agents)'], ['not_live_in', 'No live-in landlords']])}
              </>)}
              {group('About you', <>
                {select('for', 'The room is for', 'Anyone', [['female', 'A woman'], ['male', 'A man'], ['couple', 'A couple']])}
                {number('age', 'Your age', 18, 99)}
                {select('job', 'You are', 'Either', [['professional', 'A professional'], ['student', 'A student']])}
                {select('uni', 'Near a university', 'No', UNIVERSITIES.map(([n]) => [n, n] as Option))}
              </>)}
              {group('Dates and length of stay', <>
                <label className="block"><span className={label}>Move in by</span><input type="date" name="from" defaultValue={sp.get('from') || ''} className={field} /></label>
                {select('stay', 'You want to stay', 'Any length', [['1', '1 month'], ['3', '3 months'], ['6', '6 months'], ['12', '1 year'], ['24', '2 years']])}
                {select('days', 'Days available', 'Any', Object.entries(DAYS))}
              </>)}
              {group('Who lives there', <>
                {select('house', 'Household', 'Any', Object.entries(HOUSEHOLD_GENDER))}
                {select('housejob', 'Housemates are', 'Any', Object.entries(HOUSEHOLD_JOB))}
                {number('hmin', 'Housemate age from', 18, 99)}
                {number('hmax', 'Housemate age to', 18, 99)}
                {number('smin', 'Bedrooms, from', 1, 20)}
                {number('smax', 'Bedrooms, to', 1, 20)}
              </>)}
              <label className="block"><span className={label}>Keywords</span><input name="kw" maxLength={80} defaultValue={sp.get('kw') || ''} placeholder="balcony, quiet, station" className={field} /></label>
              <div className="grid gap-2 border-t border-slate-100 pt-3">
                {PANEL_FLAGS.map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" name={k} value="1" defaultChecked={sp.get(k) === '1'} className="h-4 w-4 accent-[#007cf0]" />{l}</label>)}
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 p-4">
              <button type="button" onClick={() => { setOpen(false); onApply(Object.fromEntries(NAMES.map((k) => [k, '']))); }} className="text-sm font-semibold text-slate-500 hover:underline">Clear filters</button>
              <button className={btn}>Show rooms{used === 0 ? ` (${total.toLocaleString()})` : ''}</button>
            </div>
          </form>
        </div>, document.body)}
    </>
  );
}
