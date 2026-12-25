export const runtime = 'edge';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { RoomForm } from '@/components/room-form';

export const metadata: Metadata = { title: 'Edit room', robots: { index: false } };

export default function Page({ params }: { params: { id: string } }) {
  return <Shell narrow><RoomForm id={params.id} /></Shell>;
}
