'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Heart, MessageSquare, Menu, X, User } from 'lucide-react';
import { Logo } from '@/components/logo';
import { useUser } from '@/components/use-user';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const links: [string, string][] = [['/rooms', 'Find a room'], ['/wanted', 'Room wanted'], ['/how-it-works', 'How it works'], ['/safety', 'Safety']];
const link = 'rounded-md px-2 py-2 font-semibold text-[#001f52] transition hover:bg-blue-50 hover:text-blue-700 sm:px-3';

/** Remembered in the browser for 5 minutes, so moving around the site doesn't query the database. */
async function readUnread(user: string, fresh: boolean) {
  const key = `rv-unread-${user}`;
  try {
    const [at, n] = JSON.parse(sessionStorage.getItem(key) || '[0,0]');
    if (!fresh && Date.now() - at < 300_000) return Number(n);
  } catch {}
  const { data } = await createSupabaseBrowserClient().rpc('unread_count');
  try { sessionStorage.setItem(key, JSON.stringify([Date.now(), Number(data) || 0])); } catch {}
  return Number(data) || 0;
}

export function Nav() {
  const user = useUser();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!user) return setUnread(0);
    readUnread(user.id, path.startsWith('/messages')).then(setUnread);
  }, [user, path]);
  return (
    <header className="sticky top-0 z-[1100] border-b border-slate-200 bg-white shadow-sm">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center gap-2 px-3 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Roomverb home" className="shrink-0"><Logo height={34} /></Link>
        <nav className="ml-6 hidden items-center gap-0.5 text-sm lg:flex">{links.map(([h, l]) => <Link key={h} href={h} className={link}>{l}</Link>)}</nav>
        <div className="ml-auto flex items-center gap-0.5 text-sm sm:gap-1">
          <Link href="/saved" className={`${link} hidden sm:block`} aria-label="Saved rooms"><Heart className="h-5 w-5" /></Link>
          <Link href="/messages" className={`${link} flex items-center`} aria-label="Messages">
            <MessageSquare className="h-5 w-5" />
            {unread > 0 && <span className="ml-1 rounded-full bg-[#007cf0] px-1.5 text-xs font-bold text-white">{unread}</span>}
          </Link>
          <Link href={user ? '/account' : '/login'} className={`${link} hidden items-center gap-1.5 md:flex`}><User className="h-4 w-4" />{user ? 'My account' : 'Log in'}</Link>
          <Link href="/post" className="whitespace-nowrap rounded-lg bg-[#007cf0] px-3 py-2 font-bold text-white hover:bg-[#0069cc]">Post an ad</Link>
          <button type="button" className={`${link} lg:hidden`} onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-slate-100 px-4 py-3 text-sm lg:hidden">
          {[...links, ['/saved', 'Saved rooms'] as [string, string], [user ? '/account' : '/login', user ? 'My account' : 'Log in'] as [string, string]].map(([h, l]) => <Link key={h} href={h} className={`${link} block`}>{l}</Link>)}
        </nav>
      )}
    </header>
  );
}
