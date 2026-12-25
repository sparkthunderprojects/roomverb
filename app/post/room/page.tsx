export const runtime = 'edge';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { RoomForm } from '@/components/room-form';

export const metadata: Metadata = { title: 'Advertise a room', robots: { index: false } };

export default function Page() {
  return <Shell narrow><RoomForm /></Shell>;
}
