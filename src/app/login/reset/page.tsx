import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { PASSWORD_MIN } from '@/lib/password';
import { confirmResetAction, requestResetAction } from './actions';

export const metadata = { title: 'Reset your password · IsokoX' };
const ERR: Record<string, string> = { code: 'That code is wrong or has expired. Check the text message, or ask for a new code.', short: `Choose a password of at least ${PASSWORD_MIN} characters.` };

/** Forgot your password: get a code by text message, then choose a new password. */
export default async function ResetPage({ searchParams }: { searchParams: Promise<{ step?: string; u?: string; error?: string }> }) {
  const sp = await searchParams;
  const codeStep = sp.step === 'code';
  return (<>
    <header className="bg-white border-b border-line flex items-center justify-between px-5 md:px-10 h-16 md:h-[76px]"><Logo /><Link href="/login" className="text-sm font-semibold text-ink px-4 py-3 rounded-full hover:bg-wash no-underline">Back to log in</Link></header>
    <main className="max-w-[480px] mx-auto px-5 py-14">
      <section className="border border-line rounded-3xl shadow-card p-8 flex flex-col gap-5">
        <h1 className="text-2xl font-bold tracking-tight">Reset your password</h1>
        {sp.error && ERR[sp.error] && <div role="alert" className="rounded-xl bg-[#FDE7E9] text-[#8C1D18] px-4 py-3 text-sm">{ERR[sp.error]}</div>}
        {!codeStep ? (
          <form action={requestResetAction} className="flex flex-col gap-4">
            <p className="text-[15px] text-[#484848]">Enter your username. We send a 6-digit code to the phone number on your account.</p>
            <div><label className="lbl" htmlFor="ru">Username</label><input id="ru" name="username" required autoComplete="username" autoCapitalize="none" className="field" /></div>
            <button className="btn btn-primary">Send me a code</button>
            <p className="text-sm text-mute">No phone number on your account? <Link href="/help" className="underline">Contact support</Link>.</p>
          </form>
        ) : (
          <form action={confirmResetAction} className="flex flex-col gap-4">
            <p role="status" className="text-[15px] text-[#484848]">If <b>{sp.u || 'that account'}</b> has a phone number, a code is on its way. It works for 15 minutes.</p>
            <input type="hidden" name="username" value={sp.u ?? ''} />
            <div><label className="lbl" htmlFor="rc">Code</label><input id="rc" name="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="field tracking-[0.3em]" /></div>
            <div><label className="lbl" htmlFor="rp">New password</label><input id="rp" name="password" type="password" required minLength={PASSWORD_MIN} autoComplete="new-password" className="field" /></div>
            <button className="btn btn-primary">Save new password</button>
            <Link href="/login/reset" className="text-sm underline">Didn&apos;t get it? Send a new code</Link>
          </form>
        )}
      </section>
    </main>
  </>);
}
