import { Search } from 'lucide-react';
import { field, btn } from '@/components/ui';
import { FLAGS, one, type Params } from '@/lib/search';
import { ADVERTISER, ROOM_TYPE } from '@/lib/rooms';

const RENTS = [400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000];

/** A plain GET form, so searches work without JavaScript and every result page has a shareable address. */
export function SearchForm({ params }: { params: Params }) {
  const open = !!(one(params, 'min') || one(params, 'type') || one(params, 'by') || one(params, 'from') || FLAGS.some(([k]) => one(params, k)));
  return (
    <form action="/rooms" method="get" className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="grid gap-2 sm:grid-cols-[1fr_10rem_10rem_10rem_auto]">
        <input name="q" defaultValue={one(params, 'q')} placeholder="Town or postcode, e.g. Leeds or SW18" aria-label="Town or postcode" className={field} />
        <select name="radius" defaultValue={one(params, 'radius')} aria-label="Distance" className={field}>
          <option value="">This area only</option>
          {[1, 3, 5, 10, 20].map((n) => <option key={n} value={n}>Within {n} mile{n > 1 ? 's' : ''}</option>)}
        </select>
        <select name="max" defaultValue={one(params, 'max')} aria-label="Maximum rent per month" className={field}>
          <option value="">Any max rent</option>
          {RENTS.map((n) => <option key={n} value={n}>Up to £{n.toLocaleString()} pcm</option>)}
        </select>
        <select name="sort" defaultValue={one(params, 'sort')} aria-label="Sort by" className={field}>
          <option value="">Newest first</option>
          <option value="low">Lowest rent</option>
          <option value="high">Highest rent</option>
        </select>
        <button className={btn}><Search className="h-4 w-4" />Search</button>
      </div>
      <details open={open} className="mt-2">
        <summary className="cursor-pointer px-1 py-1 text-sm font-semibold text-blue-700">More filters</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-4">
          <select name="min" defaultValue={one(params, 'min')} aria-label="Minimum rent" className={field}>
            <option value="">Any min rent</option>
            {RENTS.map((n) => <option key={n} value={n}>From £{n.toLocaleString()} pcm</option>)}
          </select>
          <select name="type" defaultValue={one(params, 'type')} aria-label="Room type" className={field}>
            <option value="">Any room type</option>
            {Object.entries(ROOM_TYPE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select name="by" defaultValue={one(params, 'by')} aria-label="Advertised by" className={field}>
            <option value="">Any advertiser</option>
            {Object.entries(ADVERTISER).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm text-slate-600"><span className="shrink-0">Available by</span><input type="date" name="from" defaultValue={one(params, 'from')} className={field} /></label>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 px-1 pb-1">
          {FLAGS.map(([k, , l]) => (
            <label key={k} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" name={k} value="1" defaultChecked={one(params, k) === '1'} className="h-4 w-4 accent-[#007cf0]" />{l}</label>
          ))}
        </div>
      </details>
    </form>
  );
}
