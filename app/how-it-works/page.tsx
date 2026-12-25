import type { Metadata } from 'next';
import { Prose } from '@/components/prose';

export const metadata: Metadata = { title: 'How Roomverb works', alternates: { canonical: '/how-it-works' } };

export default function Page() {
  return <Prose title="How Roomverb works"  sections={[
    ['Looking for a room', <p key="a">Search by town or postcode, set your budget and filters, save the rooms you like and message the advertiser. You can also post a room wanted ad so they find you.</p>],
    ['Letting a room', <p key="a">Post an advert with photos and a description of the home and who lives there. Only the first half of your postcode and an approximate area are shown. Mark it as let when it is taken.</p>],
    ['Messages', <p key="a">Enquiries stay on Roomverb, so nobody sees your email address unless you choose to share it.</p>],
    ['Lodger or tenant?', <p key="a">If you live in the home and rent out a room, the person is usually a lodger and has different rights from a tenant. Check which applies on GOV.UK before you agree terms.</p>],
  ]} />;
}
