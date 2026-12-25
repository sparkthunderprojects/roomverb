import { Shell } from '@/components/shell';
import { CONTACT_EMAIL, LEGAL_UPDATED } from '@/lib/site';
import { card } from '@/components/ui';

export function Prose({ title, sections, dated }: { title: string; sections: [string, React.ReactNode][]; dated?: boolean }) {
  return (
    <Shell narrow>
      <h1 className="text-3xl font-extrabold text-[#001f52]">{title}</h1>
      {dated && <p className="mt-1 text-sm text-slate-500">Last updated {LEGAL_UPDATED}</p>}
      <div className={`${card} mt-5 space-y-6 p-6 leading-relaxed text-slate-700`}>
        {sections.map(([h, body]) => <section key={h}><h2 className="mb-1.5 text-lg font-bold text-[#001f52]">{h}</h2><div className="space-y-2">{body}</div></section>)}
        {CONTACT_EMAIL && <p className="border-t pt-4 text-sm">Contact us: <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>}
      </div>
    </Shell>
  );
}
