import Link from 'next/link';
import { Shell } from '@/components/Chrome';
import { Icon } from '@/components/Icon';
import { POLICY } from '@/lib/config';
export default async function Thanks({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  return (
    <Shell><main className="max-w-[640px] mx-auto px-5 py-20 text-center flex flex-col items-center gap-5">
      <span className="w-16 h-16 rounded-full bg-success-soft flex items-center justify-center"><Icon name="check" size={32} className="text-success" sw={2.4} /></span>
      <h1 className="text-3xl font-bold tracking-tight">Request received</h1>
      <p className="text-subhead text-ink-soft leading-relaxed">Your reference is <b>{ref}</b>. We will call you within {POLICY.requestCallbackHours} hours.</p>
      <div className="flex gap-3 flex-wrap justify-center"><Link href="/account?tab=requests" className="btn btn-dark">Track my request</Link><Link href="/" className="btn btn-soft">Keep browsing</Link></div>
    </main></Shell>
  );
}
