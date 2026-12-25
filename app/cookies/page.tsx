import type { Metadata } from 'next';
import { Prose } from '@/components/prose';

export const metadata: Metadata = { title: 'Cookies', alternates: { canonical: '/cookies' } };

export default function Page() {
  return <Prose title="Cookies" dated sections={[
    ['Essential only', <p key="a">We set cookies to keep you signed in. Your browser also keeps your unread count and saved rooms for the visit so pages load faster. We set no advertising or tracking cookies.</p>],
  ]} />;
}
