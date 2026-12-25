export const runtime = 'edge';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { WantedForm } from '@/components/wanted-form';

export const metadata: Metadata = { title: 'Edit advert', robots: { index: false } };

export default function Page({ params }: { params: { id: string } }) {
  return <Shell narrow><WantedForm id={params.id} /></Shell>;
}
