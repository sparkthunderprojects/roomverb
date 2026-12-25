'use client';
import Link from 'next/link';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { btn, card, field, label } from '@/components/ui';
import { safePath } from '@/lib/rooms';

export type Mode = 'login' | 'signup' | 'forgot' | 'reset';
const TITLES: Record<Mode, string> = { login: 'Log in', signup: 'Create your account', forgot: 'Reset your password', reset: 'Choose a new password' };

export function AuthForm({ mode, redirect }: { mode: Mode; redirect?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const next = safePath(redirect);
  const keep = redirect ? `?redirect=${encodeURIComponent(next)}` : '';

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email') || '').trim();
    const password = String(f.get('password') || '');
    const sb = createSupabaseBrowserClient();
    const origin = window.location.origin;
    setBusy(true); setError(''); setNotice('');
    if (mode === 'login') {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (!error) return window.location.assign(next);
      setError(error.message);
    } else if (mode === 'signup') {
      const display_name = String(f.get('name') || '').trim();
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name }, emailRedirectTo: `${origin}${next}` } });
      if (error) setError(error.message);
      else if (data.session) {
        await sb.from('profiles').insert({ id: data.session.user.id, display_name });
        return window.location.assign(next);
      } else setNotice('Check your email and follow the link to finish creating your account.');
    } else if (mode === 'forgot') {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/reset-password` });
      if (error) setError(error.message);
      else setNotice('If there is an account for that address, a reset link is on its way.');
    } else {
      const { error } = await sb.auth.updateUser({ password });
      if (!error) return window.location.assign('/account');
      setError(error.message);
    }
    setBusy(false);
  };

  return (
    <div className={`${card} mx-auto max-w-md p-7`}>
      <h1 className="text-2xl font-extrabold text-[#001f52]">{TITLES[mode]}</h1>
      <form onSubmit={submit} className="mt-5 space-y-4">
        {mode === 'signup' && <div><label className={label} htmlFor="name">First name</label><input id="name" name="name" required minLength={2} maxLength={40} autoComplete="given-name" className={field} /></div>}
        {mode !== 'reset' && <div><label className={label} htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" className={field} /></div>}
        {mode !== 'forgot' && <div><label className={label} htmlFor="password">{mode === 'reset' ? 'New password' : 'Password'}</label><input id="password" name="password" type="password" required minLength={mode === 'login' ? undefined : 8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className={field} /></div>}
        {mode === 'signup' && (
          <label className="flex items-start gap-2 text-sm text-slate-600">
            <input type="checkbox" required className="mt-1 accent-[#007cf0]" />
            <span>I am 18 or over and agree to the <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy notice</Link>.</span>
          </label>
        )}
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">{notice}</p>}
        <button disabled={busy} className={`${btn} w-full`}>{busy ? 'Please wait…' : mode === 'forgot' ? 'Send reset link' : mode === 'reset' ? 'Save password' : TITLES[mode]}</button>
      </form>
      <div className="mt-4 space-y-1 text-center text-sm text-slate-600">
        {mode === 'login' && <><p>New here? <Link href={`/signup${keep}`} className="font-semibold text-blue-700 hover:underline">Create an account</Link></p><p><Link href="/forgot-password" className="hover:underline">Forgot your password?</Link></p></>}
        {mode === 'signup' && <p>Already registered? <Link href={`/login${keep}`} className="font-semibold text-blue-700 hover:underline">Log in</Link></p>}
      </div>
    </div>
  );
}
