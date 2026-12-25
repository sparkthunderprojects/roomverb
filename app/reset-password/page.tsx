export const runtime = 'edge';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { AuthForm } from '@/components/auth-form';

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } };

export default function Page({ searchParams }: { searchParams: { redirect?: string } }) {
  return <Shell><AuthForm mode="reset" redirect={searchParams.redirect} /></Shell>;
}
