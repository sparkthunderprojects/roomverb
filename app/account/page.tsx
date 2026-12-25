export const runtime = 'edge';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { Account } from '@/components/account';

export const metadata: Metadata = { title: 'My account', robots: { index: false } };

export default function Page() {
  return <Shell narrow><Account /></Shell>;
}
