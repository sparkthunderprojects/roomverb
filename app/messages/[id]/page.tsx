export const runtime = 'edge';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { Thread } from '@/components/thread';

export const metadata: Metadata = { title: 'Conversation', robots: { index: false } };

export default function Page({ params }: { params: { id: string } }) {
  return <Shell narrow><Thread id={params.id} /></Shell>;
}
