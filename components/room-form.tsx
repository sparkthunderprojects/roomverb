'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImagePlus, X } from 'lucide-react';
import { useUser, ensureProfile } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { uploadImage, deleteImage } from '@/lib/upload';
import { bumpPublicData } from '@/lib/revalidate';
import { btn, card, field, label } from '@/components/ui';
import { ADVERTISER, DAYS, HOUSEHOLD_GENDER, HOUSEHOLD_JOB, PROPERTY_TYPE, ROOM_TYPE, POSTCODE_RE, fiveWeeks, money, today } from '@/lib/rooms';

type Photo = { key: string; url: string; file?: File };
const CHECKS: [string, string][] = [['bills_included', 'Bills included in the rent'], ['furnished', 'Furnished'], ['broadband', 'Broadband'], ['parking', 'Parking'], ['garden', 'Garden or terrace'], ['has_pets', 'Pets already live here'], ['couples_ok', 'Couples welcome'], ['smoking_ok', 'Smoking allowed'], ['pets_considered', 'Pets considered'], ['living_room', 'Shared living room'], ['disabled_access', 'Disabled access'], ['vegetarian_preferred', 'Vegetarian or vegan home'], ['short_term', 'Short term let']];

export function RoomForm({ id }: { id?: string }) {
  const user = useUser();
  const router = useRouter();
  const [v, setV] = useState<Record<string, any>>({ advertiser_type: 'live_in_landlord', property_type: 'house', room_type: 'double', available_from: today(), furnished: true, broadband: true, preferred_occupation: 'any', preferred_gender: 'any', rooms_available: 1, days_available: 'all' });
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'saving' | 'missing'>(id ? 'loading' : 'ready');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id || !user) return;
    createSupabaseBrowserClient().from('rooms').select('*, room_images(url, position), room_addresses(address_line, postcode)').eq('id', id).eq('owner_id', user.id).maybeSingle().then(({ data }) => {
      if (!data) return setState('missing');
      const { room_images, room_addresses, ...room } = data as any;
      const address = Array.isArray(room_addresses) ? room_addresses[0] : room_addresses;
      setV({ ...room, address_line: address?.address_line || '', postcode: address?.postcode || '' });
      setPhotos([...room_images].sort((a, b) => a.position - b.position).map((i) => ({ key: i.url, url: i.url })));
      setState('ready');
    });
  }, [id, user]);

  const set = (k: string, value: any) => setV((x) => ({ ...x, [k]: value }));
  const input = (k: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <input id={k} className={field} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} {...props} />;
  const select = (k: string, options: [string, string][]) => <select id={k} className={field} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)}>{options.map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select>;
  const row = (k: string, text: string, el: React.ReactNode, hint?: string) => <div><label htmlFor={k} className={label}>{text}</label>{el}{hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}</div>;
  const num = (x: any) => (x === '' || x == null ? null : Math.round(Number(x)));

  const shares = v.advertiser_type === 'live_in_landlord' || v.advertiser_type === 'flatmate';
  const lodger = v.advertiser_type === 'live_in_landlord';
  const overDeposit = !lodger && Number(v.deposit) > 0 && Number(v.rent_pcm) > 0 && Number(v.deposit) > fiveWeeks(Number(v.rent_pcm));

  const addFiles = (list: FileList | null) => {
    const next = Array.from(list || []).filter((f) => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= 8_000_000);
    if (next.length !== (list?.length || 0)) setError('Photos must be JPG, PNG or WebP and under 8 MB each.');
    setPhotos((p) => [...p, ...next.map((file) => ({ key: `${file.name}-${file.lastModified}-${Math.random()}`, url: URL.createObjectURL(file), file }))].slice(0, 10));
  };
  const drop = (p: Photo) => { setPhotos((list) => list.filter((x) => x.key !== p.key)); if (!p.file) setRemoved((r) => [...r, p.url]); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    const pc = String(v.postcode || '').toUpperCase().trim().match(POSTCODE_RE);
    if (!pc) return setError('Enter a full UK postcode, for example SW18 1AA.');
    setState('saving');
    const stop = (m: string) => { setError(m); setState('ready'); };
    const sb = createSupabaseBrowserClient();
    if (!(await ensureProfile(user.id, user.name))) return stop('A display name is needed to post an advert.');

    // Rounded to about 100 metres so the map never pins the front door.
    let latitude: number | null = null, longitude: number | null = null;
    try {
      const res = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(pc[0])}`);
      if (res.status === 404) return stop('We could not find that postcode. Please check it.');
      const j: any = await res.json();
      if (j.result?.latitude != null) { latitude = Math.round(j.result.latitude * 1000) / 1000; longitude = Math.round(j.result.longitude * 1000) / 1000; }
    } catch { /* lookup is down: save without a map position */ }

    const room = {
      title: String(v.title || '').trim(), description: String(v.description || '').trim(), town: String(v.town || '').trim(), outcode: pc[1], latitude, longitude,
      advertiser_type: v.advertiser_type, property_type: v.property_type, room_type: v.room_type,
      rent_pcm: num(v.rent_pcm), deposit: num(v.deposit), available_from: v.available_from, preferred_stay_months: num(v.preferred_stay_months),
      rooms_in_home: num(v.rooms_in_home), people_in_home: num(v.people_in_home),
      preferred_occupation: v.preferred_occupation, preferred_gender: shares ? v.preferred_gender : 'any',
      rooms_available: num(v.rooms_available) || 1, max_stay_months: num(v.max_stay_months), days_available: v.days_available,
      min_age: num(v.min_age), max_age: num(v.max_age),
      household_gender: v.household_gender || null, household_occupation: v.household_occupation || null,
      household_min_age: num(v.household_min_age), household_max_age: num(v.household_max_age),
      ...Object.fromEntries(CHECKS.map(([k]) => [k, !!v[k]])),
    };
    let roomId = id;
    if (roomId) {
      const { error } = await sb.from('rooms').update(room).eq('id', roomId);
      if (error) return stop(error.message);
    } else {
      const { data, error } = await sb.from('rooms').insert(room).select('id').single();
      if (error) return stop(error.message);
      roomId = data.id as string;
    }
    const { error: addressError } = await sb.from('room_addresses').upsert({ room_id: roomId, address_line: String(v.address_line || '').trim() || null, postcode: `${pc[1]} ${pc[2]}` });
    if (addressError) {
      if (!id) await sb.from('rooms').delete().eq('id', roomId);
      return stop(addressError.message);
    }

    let photoProblem = '';
    const urls: string[] = [];
    for (const p of photos) {
      if (!p.file) { urls.push(p.url); continue; }
      try { urls.push(await uploadImage(p.file, user.id)); } catch (err: any) { photoProblem = err.message; }
    }
    // Replace the photo list in one go so the order matches what is on screen.
    await sb.from('room_images').delete().eq('room_id', roomId);
    if (urls.length) {
      const { error } = await sb.from('room_images').insert(urls.map((url, position) => ({ room_id: roomId, url, position })));
      if (error) photoProblem = error.message;
    }
    await sb.from('rooms').update({ cover_url: urls[0] || null }).eq('id', roomId);
    await Promise.all(removed.map(deleteImage));
    bumpPublicData();
    if (photoProblem) window.alert(`Your advert is saved, but a photo did not upload: ${photoProblem}`);
    router.push('/account');
  };

  if (state === 'missing') return <p className={`${card} p-8 text-center`}>That advert was not found on your account.</p>;
  if (state === 'loading' || !user) return <div className="h-64 animate-pulse rounded-xl bg-slate-100" />;
  const section = `${card} space-y-4 p-5`;
  const h2 = 'text-lg font-bold text-[#001f52]';

  return (
    <form onSubmit={save} className="space-y-5">
      <h1 className="text-2xl font-extrabold text-[#001f52]">{id ? 'Edit your room' : 'Advertise a room'}</h1>
      <section className={section}>
        <h2 className={h2}>Where is it?</h2>
        {row('address_line', 'House number and street (private)', input('address_line', { maxLength: 120, autoComplete: 'street-address' }))}
        <div className="grid gap-4 sm:grid-cols-2">
          {row('postcode', 'Postcode', input('postcode', { required: true, maxLength: 8, autoComplete: 'postal-code' }), 'Only the first half is shown publicly.')}
          {row('town', 'Town or city', input('town', { required: true, minLength: 2, maxLength: 60 }))}
        </div>
      </section>
      <section className={section}>
        <h2 className={h2}>The room and the home</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {row('advertiser_type', 'You are a', select('advertiser_type', Object.entries(ADVERTISER)))}
          {row('property_type', 'Property', select('property_type', Object.entries(PROPERTY_TYPE)))}
          {row('room_type', 'Room', select('room_type', Object.entries(ROOM_TYPE)))}
          {row('rooms_in_home', 'Bedrooms in the home', input('rooms_in_home', { type: 'number', min: 1, max: 20 }))}
          {row('people_in_home', 'People living there now', input('people_in_home', { type: 'number', min: 0, max: 30 }))}
          {row('available_from', 'Available from', input('available_from', { type: 'date', required: true }))}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {row('rent_pcm', 'Rent per month (£)', input('rent_pcm', { type: 'number', required: true, min: 50, max: 10000 }), 'Show the real figure. Do not take higher offers.')}
          {row('deposit', 'Deposit (£)', input('deposit', { type: 'number', min: 0, max: 20000 }))}
          {row('preferred_stay_months', 'Hoping they stay (months)', input('preferred_stay_months', { type: 'number', min: 1, max: 36 }), 'A preference only, not a fixed term.')}
          {row('max_stay_months', 'Longest stay (months)', input('max_stay_months', { type: 'number', min: 1, max: 36 }), 'Leave blank if open ended.')}
          {row('rooms_available', 'Rooms available', input('rooms_available', { type: 'number', min: 1, max: 20 }))}
          {row('days_available', 'Days available', select('days_available', Object.entries(DAYS)))}
        </div>
        {overDeposit && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">For a tenancy in England the deposit is usually capped at five weeks’ rent, which is {money(fiveWeeks(Number(v.rent_pcm)))} here.</p>}
        <div className="grid gap-2 sm:grid-cols-3">
          {CHECKS.map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!v[k]} onChange={(e) => set(k, e.target.checked)} className="h-4 w-4 accent-[#007cf0]" />{l}</label>)}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {row('preferred_occupation', 'Preferred occupation', select('preferred_occupation', [['any', 'Anyone'], ['professional', 'Professionals'], ['student', 'Students']]))}
          {shares && row('preferred_gender', 'Preferred gender', select('preferred_gender', [['any', 'Anyone'], ['female', 'Women'], ['male', 'Men']]), 'Only for homes you share.')}
          {row('min_age', 'Preferred age from (optional)', input('min_age', { type: 'number', min: 18, max: 99 }))}
          {row('max_age', 'Preferred age to (optional)', input('max_age', { type: 'number', min: 18, max: 99 }))}
        </div>
        <p className="text-sm font-bold text-[#001f52]">Who lives there now (optional)</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {row('household_gender', 'Household', select('household_gender', [['', 'Not said'], ...Object.entries(HOUSEHOLD_GENDER)]))}
          {row('household_occupation', 'Housemates are', select('household_occupation', [['', 'Not said'], ...Object.entries(HOUSEHOLD_JOB)]))}
          {row('household_min_age', 'Youngest age', input('household_min_age', { type: 'number', min: 18, max: 99 }))}
          {row('household_max_age', 'Oldest age', input('household_max_age', { type: 'number', min: 18, max: 99 }))}
        </div>
        {!lodger && <p className="text-xs text-slate-500">Letting in England to tenants: you cannot turn people away because they receive benefits or have children, or ask for more than one month’s rent in advance.</p>}
      </section>
      <section className={section}>
        <h2 className={h2}>Describe it</h2>
        {row('title', 'Advert title', input('title', { required: true, minLength: 8, maxLength: 90, placeholder: 'Bright double room near the station' }))}
        {row('description', 'Description', <textarea id="description" required minLength={40} maxLength={4000} rows={8} value={v.description ?? ''} onChange={(e) => set('description', e.target.value)} className={field} placeholder="The room, the home, the people, the area and transport." />, 'At least 40 characters. Do not include your phone number or email.')}
      </section>
      <section className={section}>
        <h2 className={h2}>Photos</h2>
        <div className="flex flex-wrap gap-3">
          {photos.map((p, i) => (
            <div key={p.key} className="relative">
              <img src={p.url} alt={`Photo ${i + 1}`} className="h-24 w-32 rounded-lg object-cover" />
              {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-[#001f52] px-1.5 text-xs text-white">Cover</span>}
              <button type="button" onClick={() => drop(p)} aria-label={`Remove photo ${i + 1}`} className="absolute -right-2 -top-2 rounded-full border bg-white p-1 shadow"><X className="h-3 w-3" /></button>
            </div>
          ))}
          {photos.length < 10 && (
            <label className="grid h-24 w-32 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-slate-300 text-center text-xs text-slate-500 hover:border-[#007cf0]">
              <span><ImagePlus className="mx-auto mb-1 h-5 w-5" />Add photos</span>
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
            </label>
          )}
        </div>
      </section>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button disabled={state === 'saving'} className={`${btn} w-full sm:w-auto`}>{state === 'saving' ? 'Saving…' : id ? 'Save changes' : 'Publish advert'}</button>
    </form>
  );
}
