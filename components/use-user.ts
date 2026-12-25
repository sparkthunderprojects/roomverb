'use client';
import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type Me = { id: string; email?: string; name?: string };

/** The signed-in user. `undefined` while loading, `null` when signed out. */
export function useUser() {
  const [user, setUser] = useState<Me | null | undefined>(undefined);
  useEffect(() => {
    const sb = createSupabaseBrowserClient();
    const set = (s: any) => setUser((prev) => {
      if (!s?.user) return null;
      return prev?.id === s.user.id ? prev : { id: s.user.id, email: s.user.email, name: s.user.user_metadata?.display_name };
    });
    sb.auth.getSession().then(({ data }) => set(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => set(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}

/** Make sure the member has a public display name before they post or message. */
export async function ensureProfile(userId: string, fallback?: string): Promise<boolean> {
  const sb = createSupabaseBrowserClient();
  const { data } = await sb.from('profiles').select('id').eq('id', userId).maybeSingle();
  if (data) return true;
  let name = (fallback || '').trim().slice(0, 40);
  if (name.length < 2) name = (window.prompt('What first name should other members see?') || '').trim().slice(0, 40);
  if (name.length < 2) return false;
  const { error } = await sb.from('profiles').insert({ id: userId, display_name: name });
  return !error;
}
