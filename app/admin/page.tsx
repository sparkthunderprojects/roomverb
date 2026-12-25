export const runtime = 'edge';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { Admin } from '@/components/admin';

export const metadata: Metadata = { title: 'Admin', robots: { index: false } };

export default function Page() {
  return <Shell narrow><Admin /></Shell>;
}
