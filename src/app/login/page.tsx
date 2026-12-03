import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getUser } from '@/lib/session';
import { Logo } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import LoginForm from './LoginForm';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith('/') && !sp.next.startsWith('//') ? sp.next : '/account';
  if (await getUser()) redirect(next);
  return (
    <>
      <header className="bg-white border-b border-line flex items-center justify-between px-5 md:px-10 h-16 md:h-[76px]"><Logo /><Link href="/" className="text-sm font-semibold text-ink px-4 py-3 rounded-full hover:bg-wash no-underline">Back to listings</Link></header>
      <main className="max-w-[1100px] mx-auto px-5 md:px-10 py-14 flex flex-wrap gap-12 items-center justify-center">
        <section className="flex-[0_1_480px] min-w-[300px] border border-line rounded-3xl shadow-card overflow-hidden">
          <div className="p-5 text-center border-b border-line font-semibold">Log in or sign up</div>
          <div className="p-8 flex flex-col gap-5"><h1 className="text-2xl font-bold tracking-tight">Welcome to IsokoX</h1>{sp.reset && <div role="status" className="rounded-xl bg-[#E3F4EA] text-[#0B5D33] px-4 py-3 text-sm">Password changed. Log in with your new password.</div>}<LoginForm next={next} /></div>
        </section>
        <aside className="flex-[1_1_320px] max-w-[420px] flex flex-col gap-6">
          <h2 className="text-[32px] font-bold tracking-tight leading-tight">One account for buying, selling and renting.</h2>
          {[['heart', 'Save listings and sync across devices'], ['upload', 'Post and manage your ads'], ['chat', 'Track your requests until they are matched']].map(([i, t]) => (
            <div key={t} className="flex gap-3 items-center text-base"><Icon name={i} size={24} />{t}</div>))}
        </aside>
      </main>
    </>
  );
}
