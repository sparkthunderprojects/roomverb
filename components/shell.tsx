import { Nav } from '@/components/nav';
import { Footer } from '@/components/footer';

export function Shell({ children, narrow }: { children: React.ReactNode; narrow?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Nav />
      <main className={`mx-auto w-full flex-1 px-4 py-8 sm:px-6 lg:px-8 ${narrow ? 'max-w-3xl' : 'max-w-7xl'}`}>{children}</main>
      <Footer />
    </div>
  );
}
