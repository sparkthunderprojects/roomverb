'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, ensureProfile } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';
import { btn, card, field, label } from '@/components/ui';
import { titleCase, today } from '@/lib/rooms';

export function WantedForm({ id }: { id?: string }) {
  const user = useUser();
  const router = useRouter();
  const [v, setV] = useState<Record<string, any>>({ occupation: 'professional', move_from: today() });
  const [state, setState] = useState<'loading' | 'ready' | 'saving' | 'missing'>(id ? 'loading' : 'ready');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id || !user) return;
    createSupabaseBrowserClient().from('wanted').select('*').eq('id', id).eq('owner_id', user.id).maybeSingle().then(({ data }) => {
      if (!data) return setState('missing');
      setV({ ...data, towns: data.towns.join(', ') });
      setState('ready');
    });
  }, [id, user]);

  const set = (k: string, value: any) => setV((x) => ({ ...x, [k]: value }));
  const input = (k: string, text: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label htmlFor={k} className={label}>{text}</label><input id={k} className={field} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} {...props} /></div>
  );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    const towns = String(v.towns || '').split(',').map(titleCase).filter(Boolean).slice(0, 8);
    if (!towns.length) return setError('Add at least one town.');
    setState('saving');
    const stop = (m: string) => { setError(m); setState('ready'); };
    if (!(await ensureProfile(user.id, user.name))) return stop('A display name is needed to post an advert.');
    const ad = {
      title: String(v.title || '').trim(), about: String(v.about || '').trim(), towns,
      budget_pcm: Math.round(Number(v.budget_pcm)), move_from: v.move_from, age: v.age ? Math.round(Number(v.age)) : null,
      occupation: v.occupation, couple: !!v.couple, smoker: !!v.smoker, has_pets: !!v.has_pets, gender: v.gender || null, buddy_up: !!v.buddy_up,
    };
    const sb = createSupabaseBrowserClient();
    const { error } = id ? await sb.from('wanted').update(ad).eq('id', id) : await sb.from('wanted').insert(ad);
    if (error) return stop(error.message);
    bumpPublicData();
    router.push('/account');
  };

  if (state === 'missing') return <p className={`${card} p-8 text-center`}>That advert was not found on your account.</p>;
  if (state === 'loading' || !user) return <div className="h-64 animate-pulse rounded-xl bg-slate-100" />;
  return (
    <form onSubmit={save} className="space-y-5">
      <h1 className="text-2xl font-extrabold text-[#001f52]">{id ? 'Edit your room wanted ad' : 'Post a room wanted ad'}</h1>
      <section className={`${card} space-y-4 p-5`}>
        {input('towns', 'Where do you want to live?', { required: true, maxLength: 200, placeholder: 'Leeds, Headingley' })}
        <div className="grid gap-4 sm:grid-cols-3">
          {input('budget_pcm', 'Budget per month (£)', { type: 'number', required: true, min: 50, max: 10000 })}
          {input('move_from', 'Move from', { type: 'date', required: true })}
          {input('age', 'Age (optional)', { type: 'number', min: 18, max: 99 })}
        </div>
        <div>
          <label htmlFor="occupation" className={label}>Occupation</label>
          <select id="occupation" className={field} value={v.occupation} onChange={(e) => set('occupation', e.target.value)}><option value="professional">Professional</option><option value="student">Student</option><option value="other">Other</option></select>
        </div>
        <div>
          <label htmlFor="gender" className={label}>Gender (optional)</label>
          <select id="gender" className={field} value={v.gender ?? ''} onChange={(e) => set('gender', e.target.value)}><option value="">Not said</option><option value="female">Woman</option><option value="male">Man</option></select>
        </div>
        <div className="flex flex-wrap gap-5">
          {([['couple', 'We are a couple'], ['smoker', 'I smoke'], ['has_pets', 'I have a pet'], ['buddy_up', 'Happy to team up with others and rent a whole place']] as const).map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!v[k]} onChange={(e) => set(k, e.target.checked)} className="h-4 w-4 accent-[#007cf0]" />{l}</label>)}
        </div>
        {input('title', 'Advert title', { required: true, minLength: 8, maxLength: 90, placeholder: 'Nurse looking for a quiet double room' })}
        <div>
          <label htmlFor="about" className={label}>About you</label>
          <textarea id="about" required minLength={40} maxLength={3000} rows={7} className={field} value={v.about ?? ''} onChange={(e) => set('about', e.target.value)} placeholder="What you do, what your week looks like and the home you are after." />
          <p className="mt-1 text-xs text-slate-500">This is public. Leave out your surname, workplace, phone number and email.</p>
        </div>
      </section>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button disabled={state === 'saving'} className={btn}>{state === 'saving' ? 'Saving…' : id ? 'Save changes' : 'Publish advert'}</button>
    </form>
  );
}
