export const runtime = 'edge';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { Inbox } from '@/components/inbox';

export const metadata: Metadata = { title: 'Messages', robots: { index: false } };

export default function Page() {
  return <Shell narrow><h1 className="mb-5 text-2xl font-extrabold text-[#001f52]">Messages</h1><Inbox /></Shell>;
}
