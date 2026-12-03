'use client';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { logIn, signUp } from './actions';

type Mode = 'login' | 'signup';

export default function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();

  const switchTo = (m: Mode) => { setMode(m); setErr(''); setPassword(''); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setErr('');
      const r = mode === 'login' ? await logIn(username, password) : await signUp({ name, username, password });
      if (!r.ok) return setErr(r.error || 'Something went wrong.');
      router.push(next); router.refresh();
    });
  };

  const tab = (m: Mode, label: string) => (
    <button type="button" role="tab" aria-selected={mode === m} onClick={() => switchTo(m)}
      className={`flex-1 min-h-[44px] rounded-lg text-sm font-semibold transition ${mode === m ? 'bg-white shadow-sm text-ink' : 'text-mute'}`}>{label}</button>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <div role="tablist" aria-label="Log in or sign up" className="flex gap-1 p-1 bg-wash rounded-xl">{tab('login', 'Log in')}{tab('signup', 'Sign up')}</div>

      <div className="border border-[#B0B0B0] rounded-xl overflow-hidden focus-within:border-ink">
        {mode === 'signup' && (
          <div className="px-4 py-2.5 border-b border-[#B0B0B0] focus-within:shadow-[inset_0_0_0_2px_#0B1012]"><label htmlFor="nm" className="block text-xs text-mute">Full name</label>
            <input id="nm" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="w-full text-base py-1 outline-none" /></div>
        )}
        <div className="px-4 py-2.5 border-b border-[#B0B0B0] focus-within:shadow-[inset_0_0_0_2px_#0B1012]"><label htmlFor="un" className="block text-xs text-mute">Username</label>
          <input id="un" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="w-full text-base py-1 outline-none" /></div>
        <div className="px-4 py-2.5 flex items-end gap-2 focus-within:shadow-[inset_0_0_0_2px_#0B1012]">
          <div className="flex-1"><label htmlFor="pw" className="block text-xs text-mute">Password</label>
            <input id="pw" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="w-full text-base py-1 outline-none" /></div>
          <button type="button" onClick={() => setShow(!show)} aria-pressed={show} className="text-sm font-semibold underline min-h-[44px] px-1">{show ? 'Hide' : 'Show'}</button>
        </div>
      </div>

      {mode === 'signup' && <div className="text-xs text-mute leading-relaxed">Username: 3 to 20 letters, numbers, dots or underscores. Password: at least 8 characters.</div>}
      {mode === 'signup' && <div className="text-xs text-mute leading-relaxed">By signing up you agree to the <Link href="/legal/terms" target="_blank" className="underline">Terms of Use</Link> and confirm you have read the <Link href="/legal/privacy" target="_blank" className="underline">Privacy Policy</Link>.</div>}
      {err && <div role="alert" className="text-sm text-[#8C1D18] bg-[#FDE7E9] rounded-lg px-3 py-2">{err}</div>}

      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? (mode === 'login' ? 'Logging in…' : 'Creating account…') : (mode === 'login' ? 'Log in' : 'Create account')}
      </button>

      <div className="text-sm text-center text-mute">
        {mode === 'login'
          ? <>Forgot your password? <Link href="/login/reset" className="font-semibold text-ink underline">Reset it by text message</Link></>
          : <>Already have an account? <button type="button" onClick={() => switchTo('login')} className="font-semibold text-ink underline">Log in</button></>}
      </div>
    </form>
  );
}
