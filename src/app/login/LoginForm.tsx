'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { sendCode, verifyCode } from './actions';

export default function LoginForm({ next }: { next: string }) {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [hint, setHint] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();

  const send = () => start(async () => {
    setErr(''); const r = await sendCode(phone);
    if (!r.ok) return setErr(r.error || 'Something went wrong.');
    setHint(r.dev || ''); setStep('code');
  });
  const verify = () => start(async () => {
    setErr(''); const r = await verifyCode(phone, code, name);
    if (!r.ok) return setErr(r.error || 'Something went wrong.');
    router.push(next); router.refresh();
  });

  return (
    <div className="flex flex-col gap-5">
      {step === 'phone' ? (
        <>
          <div className="border border-[#B0B0B0] rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#B0B0B0] text-sm"><span className="block text-xs text-mute">Country</span>Rwanda (+250)</div>
            <div className="px-4 py-2.5"><label htmlFor="ph" className="block text-xs text-mute">Phone number</label>
              <input id="ph" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="78X XXX XXX" className="w-full text-base py-1 outline-none" /></div>
          </div>
          <div className="text-xs text-mute leading-relaxed">We will text you a 6-digit code. Standard SMS rates may apply.</div>
          <button onClick={send} disabled={pending} className="btn btn-primary w-full">{pending ? 'Sending…' : 'Continue'}</button>
        </>
      ) : (
        <>
          <div className="text-[15px] text-[#484848]">Enter the code we sent to {phone}.</div>
          {hint && <div className="text-xs bg-wash rounded-lg px-3 py-2 text-mute">{hint}</div>}
          <div><label htmlFor="code" className="lbl">6-digit code</label><input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} className="field tracking-[0.5em] text-center text-xl" /></div>
          <div><label htmlFor="nm" className="lbl">Your name (new accounts)</label><input id="nm" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
          <button onClick={verify} disabled={pending} className="btn btn-primary w-full">{pending ? 'Checking…' : 'Verify and continue'}</button>
          <button onClick={() => { setStep('phone'); setCode(''); }} className="underline text-sm font-semibold min-h-[44px]">Use a different number</button>
        </>
      )}
      {err && <div role="alert" className="text-sm text-[#8C1D18] bg-[#FDE7E9] rounded-lg px-3 py-2">{err}</div>}
    </div>
  );
}
