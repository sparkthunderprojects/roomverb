'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useUser } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { deleteImage } from '@/lib/upload';
import { bumpPublicData } from '@/lib/revalidate';
import { btn, btnQuiet, card, field } from '@/components/ui';
import { money } from '@/lib/rooms';

type Ad = { id: string; title: string; status: string; price: number; kind: 'room' | 'wanted' };

export function Account() {
  const user = useUser();
  const [ads, setAds] = useState<Ad[] | null>(null);
  const [name, setName] = useState('');
  const [admin, setAdmin] = useState(false);
  const [note, setNote] = useState('');

  const load = useCallback(async (uid: string) => {
    const sb = createSupabaseBrowserClient();
    const [rooms, wanted, profile, isAdmin] = await Promise.all([
      sb.from('rooms').select('id, title, status, rent_pcm').eq('owner_id', uid).order('created_at', { ascending: false }),
      sb.from('wanted').select('id, title, status, budget_pcm').eq('owner_id', uid).order('created_at', { ascending: false }),
      sb.from('profiles').select('display_name').eq('id', uid).maybeSingle(),
      sb.rpc('is_admin'),
    ]);
    setAds([
      ...(rooms.data || []).map((r: any) => ({ ...r, price: r.rent_pcm, kind: 'room' as const })),
      ...(wanted.data || []).map((r: any) => ({ ...r, price: r.budget_pcm, kind: 'wanted' as const })),
    ]);
    setName(profile.data?.display_name || '');
    setAdmin(!!isAdmin.data);
  }, []);
  useEffect(() => { if (user) load(user.id); }, [user, load]);

  if (!user || !ads) return <div className="h-64 animate-pulse rounded-xl bg-slate-100" />;
  const table = (a: Ad) => (a.kind === 'room' ? 'rooms' : 'wanted');

  const setStatus = async (a: Ad, status: string) => {
    const { error } = await createSupabaseBrowserClient().from(table(a)).update({ status }).eq('id', a.id);
    if (error) return window.alert(error.message);
    bumpPublicData(); load(user.id);
  };
  const remove = async (a: Ad) => {
    if (!window.confirm(`Delete "${a.title}"? This cannot be undone.`)) return;
    const sb = createSupabaseBrowserClient();
    const images = a.kind === 'room' ? (await sb.from('room_images').select('url').eq('room_id', a.id)).data || [] : [];
    const { error } = await sb.from(table(a)).delete().eq('id', a.id);
    if (error) return window.alert(error.message);
    await Promise.all(images.map((i: any) => deleteImage(i.url)));
    bumpPublicData(); load(user.id);
  };
  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await createSupabaseBrowserClient().from('profiles').upsert({ id: user.id, display_name: name.trim() });
    setNote(error ? 'That did not save.' : 'Saved.');
    if (!error) bumpPublicData();
  };
  const signOut = async () => { await createSupabaseBrowserClient().auth.signOut(); window.location.assign('/'); };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-[#001f52]">My account</h1>
        <div className="flex gap-2">{admin && <Link href="/admin" className={btnQuiet}>Admin</Link>}<Link href="/post" className={btn}>Post an ad</Link></div>
      </div>
      <section className={`${card} p-5`}>
        <h2 className="mb-3 text-lg font-bold text-[#001f52]">My adverts</h2>
        {!ads.length && <p className="text-sm text-slate-600">You have not posted anything yet.</p>}
        <ul className="divide-y divide-slate-100">
          {ads.map((a) => {
            const done = a.kind === 'room' ? 'let' : 'found';
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{a.title}</p>
                  <p className="text-sm text-slate-500">{a.kind === 'room' ? 'Room' : 'Room wanted'} · {money(a.price)} pcm · <span className="capitalize">{a.status}</span></p>
                </div>
                {a.status === 'removed' ? <span className="text-sm text-red-600">Removed by Roomverb</span> : (
                  <div className="flex flex-wrap gap-2">
                    {a.status === 'live' && <Link href={`/${a.kind === 'room' ? 'rooms' : 'wanted'}/${a.id}`} className={btnQuiet}>View</Link>}
                    <Link href={`/edit/${a.kind}/${a.id}`} className={btnQuiet}>Edit</Link>
                    <button type="button" className={btnQuiet} onClick={() => setStatus(a, a.status === 'live' ? done : 'live')}>{a.status === 'live' ? (a.kind === 'room' ? 'Mark as let' : 'Found a room') : 'Relist'}</button>
                    <button type="button" className={btnQuiet} onClick={() => remove(a)}>Delete</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <section className={`${card} p-5`}>
        <h2 className="mb-3 text-lg font-bold text-[#001f52]">Profile</h2>
        <form onSubmit={saveName} className="flex flex-wrap items-center gap-2">
          <input aria-label="Display name" value={name} onChange={(e) => { setName(e.target.value); setNote(''); }} required minLength={2} maxLength={40} placeholder="First name shown to others" className={`${field} max-w-xs`} />
          <button className={btnQuiet}>Save name</button><span className="text-sm text-slate-500">{note}</span>
        </form>
        <p className="mt-3 text-sm text-slate-500">Signed in as {user.email}</p>
        <button type="button" onClick={signOut} className={`${btnQuiet} mt-3`}>Log out</button>
      </section>
    </div>
  );
}
