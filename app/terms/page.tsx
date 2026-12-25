import type { Metadata } from 'next';
import { Prose } from '@/components/prose';

export const metadata: Metadata = { title: 'Terms of use', alternates: { canonical: '/terms' } };

export default function Page() {
  return <Prose title="Terms of use" dated sections={[
    ['The service', <p key="a">Roomverb is a place to advertise rooms and find people to share with. We are not a letting agent or a party to any agreement between members, and we do not check every advert or member.</p>],
    ['Your account', <p key="a">You must be 18 or over. Keep your password safe and tell the truth about yourself and your advert.</p>],
    ['Adverts', <ul key="a" className="list-disc pl-5"><li>Only advertise a room you are entitled to let, with a real rent.</li><li>Do not post unlawful, discriminatory or misleading content, or other people&apos;s details or photos without permission.</li><li>Follow the letting laws that apply to you, including rules on deposits, fees, rental bidding and discrimination.</li></ul>],
    ['Messages', <p key="a">No spam, harassment or requests for money before a viewing.</p>],
    ['Removal', <p key="a">We may remove adverts and suspend accounts that break these terms.</p>],
    ['Liability', <p key="a">Check adverts, people and properties yourself. Nothing here limits any right or liability that cannot be limited by law.</p>],
  ]} />;
}
