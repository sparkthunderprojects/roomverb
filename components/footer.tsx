import Link from 'next/link';
import { Logo } from '@/components/logo';

const cols: [string, [string, string][]][] = [
  ['Renting', [['/rooms', 'Find a room'], ['/post/wanted', 'Post a room wanted ad'], ['/saved', 'Saved rooms']]],
  ['Letting', [['/post/room', 'Advertise a room'], ['/wanted', 'People looking for rooms'], ['/how-it-works', 'How it works']]],
  ['Roomverb', [['/safety', 'Stay safe'], ['/terms', 'Terms'], ['/privacy', 'Privacy'], ['/cookies', 'Cookies']]],
];

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-[1.4fr_1fr_1fr_1fr] sm:px-6 lg:px-8">
        <div><Logo tone="full" height={72} /></div>
        {cols.map(([title, links]) => (
          <div key={title}>
            <h2 className="text-sm font-bold text-[#001f52]">{title}</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">{links.map(([h, l]) => <li key={h}><Link href={h} className="hover:text-blue-700">{l}</Link></li>)}</ul>
          </div>
        ))}
      </div>
      <p className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">© {new Date().getFullYear()} Roomverb</p>
    </footer>
  );
}
