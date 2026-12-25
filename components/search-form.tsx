import { Search } from 'lucide-react';
import { field, btn, label } from '@/components/ui';
import { EXTRA_FLAGS, FLAGS, one, type Params } from '@/lib/search';
import { ADVERTISER, DAYS, HOUSEHOLD_GENDER, HOUSEHOLD_JOB, PROPERTY_TYPE, ROOM_TYPE, UNIVERSITIES } from '@/lib/rooms';

type Option = [string, string];
const BASIC = new Set(['q', 'radius', 'max', 'per', 'sort', 'page']);

/** A plain GET form, so searches work without JavaScript and every result page has a shareable address. */
export function SearchForm({ params }: { params: Params }) {
  const used = Object.keys(params).filter((k) => !BASIC.has(k) && one(params, k)).length;
  const select = (name: string, text: string, any: string, options: Option[]) => (
    <label className="block"><span className={label}>{text}</span>
      <select name={name} defaultValue={one(params, name)} className={field}>
        <option value="">{any}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
  const number = (name: string, text: string, min: number, max: number) => (
    <label className="block"><span className={label}>{text}</span><input type="number" name={name} min={min} max={max} defaultValue={one(params, name)} className={field} /></label>
  );
  const group = (title: string, children: React.ReactNode) => (
    <fieldset className="border-t border-slate-100 pt-3"><legend className="pr-2 text-sm font-bold text-[#001f52]">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
    </fieldset>
  );
  return (
    <form action="/rooms" method="get" className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_10rem_8rem_8rem_10rem_auto]">
        <input name="q" defaultValue={one(params, 'q')} placeholder="Town, postcode or ad reference" aria-label="Town, postcode or ad reference" className={field} />
        <select name="radius" defaultValue={one(params, 'radius')} aria-label="Distance" className={field}>
          <option value="">This area only</option>
          {[1, 2, 3, 4, 5, 10, 15, 20, 30, 40].map((n) => <option key={n} value={n}>Within {n} mile{n > 1 ? 's' : ''}</option>)}
        </select>
        <input name="max" type="number" min={0} defaultValue={one(params, 'max')} placeholder="Max rent £" aria-label="Maximum rent" className={field} />
        <select name="per" defaultValue={one(params, 'per')} aria-label="Rent period" className={field}>
          <option value="">per month</option>
          <option value="pw">per week</option>
        </select>
        <select name="sort" defaultValue={one(params, 'sort')} aria-label="Sort by" className={field}>
          <option value="">Newest first</option>
          <option value="low">Lowest rent</option>
          <option value="high">Highest rent</option>
          <option value="soon">Available soonest</option>
        </select>
        <button className={btn}><Search className="h-4 w-4" />Search</button>
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer px-1 py-1 text-sm font-semibold text-blue-700">More filters{used ? ` (${used} on)` : ''}</summary>
        <div className="mt-2 space-y-4 px-1 pb-2">
          {group('Room and rent', <>
            {number('min', 'Minimum rent (£)', 0, 10000)}
            {select('type', 'Room size', 'Any', Object.entries(ROOM_TYPE))}
            {select('prop', 'Property', 'Any', Object.entries(PROPERTY_TYPE))}
            {select('furnished', 'Furnishings', 'Either', [['yes', 'Furnished'], ['no', 'Unfurnished']])}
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
            <label className="block"><span className={label}>Move in by</span><input type="date" name="from" defaultValue={one(params, 'from')} className={field} /></label>
            {select('stay', 'You want to stay', 'Any length', [['1', '1 month'], ['3', '3 months'], ['6', '6 months'], ['12', '1 year'], ['24', '2 years']])}
            {select('days', 'Days available', 'Any', Object.entries(DAYS))}
          </>)}
          {group('Who lives there', <>
            {select('house', 'Household', 'Any', Object.entries(HOUSEHOLD_GENDER))}
            {select('housejob', 'Housemates are', 'Any', Object.entries(HOUSEHOLD_JOB))}
            {number('hmin', 'Housemate age from', 18, 99)}
            {number('hmax', 'Housemate age to', 18, 99)}
            {number('smin', 'Bedrooms in home, from', 1, 20)}
            {number('smax', 'Bedrooms in home, to', 1, 20)}
            <label className="block sm:col-span-2"><span className={label}>Keywords</span><input name="kw" maxLength={80} defaultValue={one(params, 'kw')} placeholder="balcony, quiet, station" className={field} /></label>
          </>)}
          <div className="grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-3 lg:grid-cols-4">
            {[...FLAGS.map(([k, , l]) => [k, l]), ...EXTRA_FLAGS].map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" name={k} value="1" defaultChecked={one(params, k) === '1'} className="h-4 w-4 accent-[#007cf0]" />{l}</label>
            ))}
          </div>
          <div className="flex gap-3"><button className={btn}>Show rooms</button><a href="/rooms" className="self-center text-sm font-semibold text-slate-500 hover:underline">Clear all</a></div>
        </div>
      </details>
    </form>
  );
}
