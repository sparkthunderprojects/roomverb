'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { useUser } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { btn, card, field } from '@/components/ui';

export function Thread({ id }: { id: string }) {
  const user = useUser();
  const [conv, setConv] = useState<any>(undefined);
  const [messages, setMessages] = useState<any[]>([]);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);

  const latest = useRef('');

  // First load fetches the conversation; after that only messages newer than the last one seen.
  const load = useCallback(async () => {
    const sb = createSupabaseBrowserClient();
    let query = sb.from('messages').select('id, sender_id, body, created_at').eq('conversation_id', id).order('created_at').limit(500);
    const first = !latest.current;
    if (!first) query = query.gt('created_at', latest.current);
    const [c, m] = await Promise.all([
      first ? sb.from('conversations').select('*, starter:profiles!conversations_starter_id_fkey(display_name), recipient:profiles!conversations_recipient_id_fkey(display_name)').eq('id', id).maybeSingle() : null,
      query,
    ]);
    if (c) setConv(c.data);
    const fresh = m.data || [];
    if (fresh.length) {
      latest.current = fresh[fresh.length - 1].created_at;
      setMessages((old) => [...old, ...fresh.filter((x) => !old.some((o) => o.id === x.id))]);
      await sb.rpc('mark_read', { p_conversation: id });
    }
  }, [id]);

  useEffect(() => {
    if (!user) return;
    load();
    // Look for replies every 30 seconds while the page is in view.
    const t = setInterval(() => { if (!document.hidden) load(); }, 30000);
    return () => clearInterval(t);
  }, [user, load]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages.length]);

  if (!user || conv === undefined) return <div className="h-64 animate-pulse rounded-xl bg-slate-100" />;
  if (!conv) return <p className={`${card} p-8 text-center`}>Conversation not found.</p>;
  const other = (conv.starter_id === user.id ? conv.recipient : conv.starter)?.display_name;
  const advert = conv.room_id ? `/rooms/${conv.room_id}` : conv.wanted_id ? `/wanted/${conv.wanted_id}` : null;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    const { error } = await createSupabaseBrowserClient().rpc('send_message', { p_conversation: id, p_body: body });
    setBusy(false);
    if (error) return setError(error.message);
    setBody(''); load();
  };

  return (
    <div className="space-y-4">
      <div>
        <Link href="/messages" className="text-sm text-blue-700 hover:underline">All messages</Link>
        <h1 className="text-2xl font-extrabold text-[#001f52]">{other}</h1>
        <p className="text-sm text-slate-500">{advert ? <Link href={advert} className="hover:underline">{conv.subject}</Link> : conv.subject}</p>
      </div>
      <div className={`${card} max-h-[55vh] space-y-3 overflow-y-auto p-4`}>
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.sender_id === user.id ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.sender_id === user.id ? 'bg-[#001f52] text-white' : 'bg-slate-100'}`}>
              <p className="whitespace-pre-line break-words">{m.body}</p>
              <p className="mt-1 text-[11px] opacity-60">{new Date(m.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex items-end gap-2">
        <textarea aria-label="Your reply" required maxLength={2000} rows={2} value={body} onChange={(e) => setBody(e.target.value)} className={field} />
        <button disabled={busy || !body.trim()} className={btn}><Send className="h-4 w-4" />Send</button>
      </form>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
