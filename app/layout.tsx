import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { SITE_NAME, SITE_URL } from '@/lib/site';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  icons: { icon: '/icon.svg' },
  title: { default: 'Roomverb | Rooms to rent and flatshares across the UK', template: `%s | ${SITE_NAME}` },
  description: 'Find a room to rent, or a flatmate to fill one. Search house shares and flat shares across the UK on Roomverb.',
  openGraph: { siteName: SITE_NAME, type: 'website', locale: 'en_GB', images: ['/logo-full.png'] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
