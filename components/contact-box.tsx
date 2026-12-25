'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Send } from 'lucide-react';
import { useUser, ensureProfile } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { btn, card, field } from '@/components/ui';

export function ContactBox({ roomId, wantedId, ownerId, name }: { roomId?: string; wantedId?: string; ownerId: string; name: string }) {
  const user = useUser();
  const router = useRouter();
  const path = usePathname();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true); setError('');
    if (!(await ensureProfile(user.id, user.name))) { setBusy(false); return setError('A display name is needed to send messages.'); }
    const { data, error } = await createSupabaseBrowserClient().rpc('contact_advertiser', { p_room: roomId || null, p_wanted: wantedId || null, p_body: body });
    setBusy(false);
    if (error) return setError(error.message);
    router.push(`/messages/${data}`);
  };

  return (
    <div className={`${card} p-5`}>
      <h2 className="text-lg font-bold text-[#001f52]">Message {name}</h2>
      {user === undefined ? <div className="mt-3 h-24 animate-pulse rounded-lg bg-slate-100" />
        : user === null ? (
          <>
            <p className="mt-1 text-sm text-slate-600">Log in or create a free account to send a message. Your email address is never shown.</p>
            <Link href={`/login?redirect=${encodeURIComponent(path)}`} className={`${btn} mt-3 w-full`}>Log in to message</Link>
          </>
        ) : user.id === ownerId ? (
          <>
            <p className="mt-1 text-sm text-slate-600">This is your advert.</p>
            <Link href={`/edit/${roomId ? 'room' : 'wanted'}/${roomId || wantedId}`} className={`${btn} mt-3 w-full`}>Edit advert</Link>
          </>
        ) : (
          <form onSubmit={send} className="mt-3 space-y-2">
            <textarea required maxLength={2000} rows={5} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Your message" placeholder="Introduce yourself: what you do, when you want to move, and any questions." className={field} />
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button disabled={busy || !body.trim()} className={`${btn} w-full`}><Send className="h-4 w-4" />{busy ? 'Sending…' : 'Send message'}</button>
            <p className="text-xs text-slate-500">Never send money before you have seen the room. <Link href="/safety" className="underline">Stay safe</Link></p>
          </form>
        )}
    </div>
  );
}
