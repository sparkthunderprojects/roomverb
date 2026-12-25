import type { Metadata } from 'next';
import { Prose } from '@/components/prose';

export const metadata: Metadata = { title: 'Privacy notice', alternates: { canonical: '/privacy' } };

export default function Page() {
  return <Prose title="Privacy notice" dated sections={[
    ['What we hold', <p key="a">Your email and password (held by our sign-in provider, Supabase), your display name, your adverts and photos, saved rooms, messages and reports you send. The sign-in account may be shared with other Sparkthunder sites.</p>],
    ['What others see', <p key="a">Your display name and adverts are public. Your email address, street address and full postcode are not shown.</p>],
    ['Why', <p key="a">To run the service you asked for, to keep it safe and to meet legal duties.</p>],
    ['Who processes it', <p key="a">Supabase (database and sign-in) and Cloudflare (hosting and photos). Postcodes are looked up with postcodes.io and maps come from OpenStreetMap.</p>],
    ['How long', <p key="a">Until you delete the advert or ask us to close your account, unless the law requires us to keep something.</p>],
    ['Your rights', <p key="a">You can ask for a copy of your data, or for it to be corrected or deleted. You can also complain to the Information Commissioner&apos;s Office.</p>],
  ]} />;
}
