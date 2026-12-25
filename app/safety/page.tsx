import type { Metadata } from 'next';
import { Prose } from '@/components/prose';

export const metadata: Metadata = { title: 'Stay safe', alternates: { canonical: '/safety' } };

export default function Page() {
  return <Prose title="Stay safe"  sections={[
    ['Before you pay anything', <p key="a">See the room in person, or on a live video call, before sending any money. Be wary of anyone who says they are abroad, pushes you to pay quickly or asks for payment by money transfer or gift card.</p>],
    ['Check who you are dealing with', <p key="a">Ask for proof that they can let the room. Get the terms in writing, keep receipts and ask how your deposit is protected.</p>],
    ['Viewing', <p key="a">Tell someone where you are going, take someone with you if you can, and leave if anything feels wrong.</p>],
    ['Protect your details', <p key="a">Do not send copies of your passport, bank details or other documents before you have viewed and are sure the advertiser is genuine.</p>],
    ['Report it', <p key="a">Use the report link on any advert that looks wrong. If you have lost money, contact your bank straight away and report it to the police or the national fraud reporting service.</p>],
  ]} />;
}
