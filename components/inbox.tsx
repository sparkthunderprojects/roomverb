'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useUser } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { card } from '@/components/ui';
import { shortDate } from '@/lib/rooms';

export function Inbox() {
  const user = useUser();
  const [list, setList] = useState<any[] | null>(null);
  useEffect(() => {
    if (!user) return;
    createSupabaseBrowserClient().from('conversations')
      .select('*, starter:profiles!conversations_starter_id_fkey(display_name), recipient:profiles!conversations_recipient_id_fkey(display_name)')
      .order('last_message_at', { ascending: false }).limit(100).then(({ data }) => setList(data || []));
  }, [user]);
  if (!user || !list) return <div className="h-64 animate-pulse rounded-xl bg-slate-100" />;
  if (!list.length) return <p className={`${card} p-10 text-center text-slate-600`}>No messages yet.</p>;
  return (
    <ul className={`${card} divide-y divide-slate-100`}>
      {list.map((c) => {
        const mine = c.starter_id === user.id;
        const read = mine ? c.starter_read_at : c.recipient_read_at;
        const unread = !read || c.last_message_at > read;
        return (
          <li key={c.id}>
            <Link href={`/messages/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-slate-50">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${unread ? 'bg-[#007cf0]' : 'bg-transparent'}`} aria-label={unread ? 'Unread' : undefined} />
              <span className="min-w-0 flex-1">
                <span className={`block ${unread ? 'font-extrabold' : 'font-semibold'}`}>{(mine ? c.recipient : c.starter)?.display_name}</span>
                <span className="block truncate text-sm text-slate-500">{c.subject}</span>
              </span>
              <span className="shrink-0 text-xs text-slate-400">{shortDate(c.last_message_at)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
