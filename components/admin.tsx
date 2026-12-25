'use client';
import { useCallback, useEffect, useState } from 'react';
import { useUser } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';
import { btnQuiet, card } from '@/components/ui';

export function Admin() {
  const user = useUser();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [wanted, setWanted] = useState<any[]>([]);

  const load = useCallback(async () => {
    const sb = createSupabaseBrowserClient();
    const { data } = await sb.rpc('is_admin');
    setAllowed(!!data);
    if (!data) return;
    const [r, a, w] = await Promise.all([
      sb.from('reports').select('*, rooms(id, title, owner_id, status), wanted(id, title, owner_id, status)').eq('resolved', false).order('created_at').limit(100),
      sb.from('rooms').select('id, title, owner_id, status').order('created_at', { ascending: false }).limit(50),
      sb.from('wanted').select('id, title, owner_id, status').order('created_at', { ascending: false }).limit(50),
    ]);
    setReports(r.data || []); setRooms(a.data || []); setWanted(w.data || []);
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  if (allowed === null) return <div className="h-64 animate-pulse rounded-xl bg-slate-100" />;
  if (!allowed) return <p className={`${card} p-8 text-center`}>This page is for Roomverb administrators.</p>;

  const run = async (p: PromiseLike<{ error: any }>) => {
    const { error } = await p;
    if (error) return window.alert(error.message);
    bumpPublicData(); load();
  };
  const sb = () => createSupabaseBrowserClient();
  const actions = (table: 'rooms' | 'wanted', ad: any) => (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={btnQuiet} onClick={() => run(sb().from(table).update({ status: ad.status === 'removed' ? 'live' : 'removed' }).eq('id', ad.id))}>{ad.status === 'removed' ? 'Restore' : 'Remove advert'}</button>
      <button type="button" className={btnQuiet} onClick={async () => {
        if (!window.confirm('Suspend this member and remove all their adverts?')) return;
        const c = sb();
        const results = [
          await c.from('banned').upsert({ id: ad.owner_id }),
          await c.from('rooms').update({ status: 'removed' }).eq('owner_id', ad.owner_id),
          await c.from('wanted').update({ status: 'removed' }).eq('owner_id', ad.owner_id),
        ];
        run(Promise.resolve({ error: results.find((x) => x.error)?.error }));
      }}>Suspend member</button>
    </div>
  );
  const list = (title: string, table: 'rooms' | 'wanted', items: any[]) => (
    <section className={`${card} p-5`}>
      <h2 className="mb-2 text-lg font-bold text-[#001f52]">{title}</h2>
      {!items.length && <p className="text-sm text-slate-500">None yet.</p>}
      <ul className="divide-y divide-slate-100">{items.map((a) => <li key={a.id} className="flex flex-wrap items-center gap-3 py-2"><span className="min-w-0 flex-1 truncate text-sm">{a.title} <span className="text-slate-400">({a.status})</span></span>{actions(table, a)}</li>)}</ul>
    </section>
  );

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-[#001f52]">Admin</h1>
      <section className={`${card} p-5`}>
        <h2 className="mb-2 text-lg font-bold text-[#001f52]">Open reports ({reports.length})</h2>
        <ul className="divide-y divide-slate-100">
          {reports.map((r) => {
            const ad = r.rooms || r.wanted;
            return (
              <li key={r.id} className="space-y-2 py-3 text-sm">
                <p className="font-semibold">{ad?.title} <span className="font-normal text-slate-400">({ad?.status})</span></p>
                <p className="text-slate-600">{r.reason}</p>
                <div className="flex flex-wrap gap-2">{ad && actions(r.rooms ? 'rooms' : 'wanted', ad)}<button type="button" className={btnQuiet} onClick={() => run(sb().from('reports').update({ resolved: true }).eq('id', r.id))}>Mark resolved</button></div>
              </li>
            );
          })}
        </ul>
      </section>
      {list('Latest rooms', 'rooms', rooms)}
      {list('Latest room wanted ads', 'wanted', wanted)}
    </div>
  );
}
