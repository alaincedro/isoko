'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Icon } from './Icon';
import { DONE_MSG } from '@/lib/adminNav';

type NavItem = { href: string; label: string; icon: string; group?: string; badge?: number };

export function AdminNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  // Keep the order of first appearance; a group's heading shows on wide screens (one-item "Settings" needs none).
  const groups = [...new Set(items.map((n) => n.group ?? ''))].map((g) => ({ g, list: items.filter((n) => (n.group ?? '') === g) }));
  const link = (n: NavItem) => {
    const active = n.href === '/admin' ? path === '/admin' : path.startsWith(n.href);
    return (
      <Link key={n.href} href={n.href} aria-current={active ? 'page' : undefined}
        className={`flex shrink-0 items-center gap-3 px-3.5 py-2.5 rounded-xl text-body min-h-[44px] no-underline whitespace-nowrap md:whitespace-normal ${active ? 'bg-surface-muted font-semibold text-ink' : 'font-medium hover:bg-surface-muted'}`}>
        <Icon name={n.icon} size={20} sw={active ? 2.2 : 1.8} className={active ? 'text-ink' : 'text-mute'} />{n.label}
        {!!n.badge && <span className="ml-auto bg-primary text-primary-fg rounded-full text-xs font-semibold px-2 py-0.5" aria-label={`${n.badge} waiting`}>{n.badge}</span>}
      </Link>
    );
  };
  return (
    <nav aria-label="Admin" className="flex md:flex-col gap-1 md:gap-4 overflow-x-auto md:overflow-y-auto -mx-1 px-1 md:mx-0 md:px-0">
      {groups.map(({ g, list }) => (
        <div key={g || 'top'} role="group" aria-label={g || undefined} className={'flex md:flex-col gap-1 shrink-0' + (g === 'Settings' ? ' md:border-t md:border-line md:pt-3' : '')}>
          {g && g !== 'Settings' && <div className="hidden md:block px-3.5 pb-0.5 text-micro font-semibold tracking-wider uppercase text-mute">{g}</div>}
          {list.map(link)}
        </div>))}
    </nav>
  );
}

// Submit button that asks before doing something hard to undo.
// Disabled until hydrated, so an early click can never skip the question.
export function ConfirmButton({ message, className, children }: { message: string; className?: string; children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return <button type="submit" disabled={!ready} className={className} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>{children}</button>;
}

// Shows a short success toast after an action redirects with ?done=<key>, then removes the param.
export function Flash() {
  const sp = useSearchParams(); const router = useRouter(); const path = usePathname();
  const key = sp.get('done');
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    setMsg(DONE_MSG[key] ?? 'Done.');
    const rest = new URLSearchParams(sp.toString()); rest.delete('done');
    router.replace(path + (rest.size ? `?${rest}` : ''), { scroll: false });
    const t = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(t);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!msg) return null;
  return (
    <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-ink text-white rounded-xl pl-4 pr-2 py-2 shadow-pop text-sm font-medium max-w-[calc(100vw-32px)]">
      <Icon name="check" size={18} sw={2.2} />{msg}
      <button onClick={() => setMsg(null)} className="ml-1 min-h-[36px] min-w-[36px] rounded-lg hover:bg-surface/10" aria-label="Dismiss">✕</button>
    </div>
  );
}
