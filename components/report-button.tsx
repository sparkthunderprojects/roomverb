'use client';
import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Flag } from 'lucide-react';
import { useUser } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function ReportButton({ roomId, wantedId }: { roomId?: string; wantedId?: string }) {
  const user = useUser();
  const router = useRouter();
  const path = usePathname();
  const [done, setDone] = useState(false);
  const report = async () => {
    if (!user) return router.push(`/login?redirect=${encodeURIComponent(path)}`);
    const reason = window.prompt('What is wrong with this advert?')?.trim();
    if (!reason) return;
    if (reason.length < 5) return window.alert('Please add a little more detail.');
    const { error } = await createSupabaseBrowserClient().from('reports').insert({ room_id: roomId || null, wanted_id: wantedId || null, reason: reason.slice(0, 1000) });
    if (error) return window.alert('That did not send. Please try again.');
    setDone(true);
  };
  if (done) return <p className="text-sm text-slate-500">Thanks. We will take a look.</p>;
  return <button type="button" onClick={report} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-red-600"><Flag className="h-4 w-4" />Report this advert</button>;
}
