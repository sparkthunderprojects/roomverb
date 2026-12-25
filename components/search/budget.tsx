'use client';
/** "My budget": a monthly figure kept on this device, used to mark each result. */
import { useEffect, useState } from 'react';
import { Wallet } from 'lucide-react';
import { money } from '@/lib/rooms';

const KEY = 'rv-budget';
const EVENT = 'rv-budget-change';

export function useBudget() {
  const [budget, set] = useState(0);
  useEffect(() => {
    const read = () => { try { set(Number(localStorage.getItem(KEY)) || 0); } catch {} };
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  return budget;
}

export function BudgetControl() {
  const budget = useBudget();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const apply = (v: string) => {
    try { if (Number(v) > 0) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch {}
    window.dispatchEvent(new Event(EVENT));
    setOpen(false);
  };
  return (
    <div className="relative">
      <button type="button" aria-expanded={open} onClick={() => { setDraft(budget ? String(budget) : ''); setOpen(!open); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-blue-300">
        <Wallet className="h-4 w-4 text-slate-400" />{budget ? `Budget ${money(budget)}` : 'My budget'}
      </button>
      {open && (
        <form onSubmit={(e) => { e.preventDefault(); apply(draft); }} className="absolute right-0 top-11 z-50 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <label className="block text-xs font-semibold text-slate-600">Most you want to pay a month
            <input type="number" min={0} max={20000} value={draft} onChange={(e) => setDraft(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal outline-none focus:border-[#007cf0]" placeholder="£ per month" />
          </label>
          <div className="mt-2 flex justify-between">
            <button type="button" onClick={() => apply('')} className="text-xs font-semibold text-slate-500 hover:underline">Remove</button>
            <button className="rounded-lg bg-[#001f52] px-3 py-1.5 text-xs font-bold text-white">Save</button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">Kept on this device. It marks results, it does not filter them.</p>
        </form>
      )}
    </div>
  );
}

export function BudgetFit({ rent }: { rent: number }) {
  const budget = useBudget();
  if (!budget) return null;
  const over = rent - budget;
  return <span className={`rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wide shadow-sm ${over <= 0 ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'}`}>{over <= 0 ? 'Within budget' : `${money(over)} over budget`}</span>;
}
