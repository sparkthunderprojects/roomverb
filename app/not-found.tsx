import Link from 'next/link';
import { Shell } from '@/components/shell';
import { btn, card } from '@/components/ui';

export default function NotFound() {
  return (
    <Shell narrow>
      <div className={`${card} p-10 text-center`}>
        <h1 className="text-2xl font-extrabold text-[#001f52]">That page isn&apos;t here</h1>
        <p className="mt-2 text-slate-600">The room may have been let or the advert taken down.</p>
        <Link href="/rooms" className={`${btn} mt-4`}>Find a room</Link>
      </div>
    </Shell>
  );
}
