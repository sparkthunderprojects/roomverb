export const runtime = 'edge';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { WantedForm } from '@/components/wanted-form';

export const metadata: Metadata = { title: 'Post a room wanted ad', robots: { index: false } };

export default function Page() {
  return <Shell narrow><WantedForm /></Shell>;
}
