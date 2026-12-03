'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Icon } from './Icon';

/** Phone tab bar: Categories · Saved · Sell · Inbox. The logo is home, the header has the search box and the menu is the account, so none is repeated here. */
export function BottomNav({ unread = 0, sellLabel }: { unread?: number; signedIn?: boolean; sellLabel: string }) {
  const path = usePathname(), tab = useSearchParams().get('tab');
  const items = [
    { href: '/categories', icon: 'grid', label: 'Categories', on: path.startsWith('/categories') },
    { href: '/account?tab=favorites', icon: 'heart', label: 'Saved', on: path === '/account' && tab === 'favorites' },
    { href: '/post', icon: 'plus', label: sellLabel, on: path.startsWith('/post'), main: true },
    { href: '/messages', icon: 'chat', label: 'Inbox', on: path.startsWith('/messages'), badge: unread },
  ];
  return (
    <nav aria-label="Main" className="bottom-nav md:hidden fixed bottom-0 inset-x-0 z-50 bg-surface/95 backdrop-blur-xl border-t border-line pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-4 h-16">
        {items.map((x) => (
          <Link key={x.label} href={x.href} aria-current={x.on ? 'page' : undefined} className={'flex flex-col items-center justify-center gap-1 text-xs no-underline ' + (x.on ? 'text-ink font-semibold' : 'text-mute font-medium')}>
            {x.main
              ? <span className="w-11 h-8 rounded-full bg-primary text-primary-fg grid place-items-center"><Icon name="plus" size={18} sw={2.4} /></span>
              : <span className="relative"><Icon name={x.icon} size={22} sw={x.on ? 2.1 : 1.7} className={x.on ? 'text-primary-deep' : ''} />
                {!!x.badge && <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-primary text-primary-fg text-[10px] font-bold grid place-items-center ring-2 ring-white">{x.badge > 9 ? '9+' : x.badge}</span>}</span>}
            {x.label}
          </Link>))}
      </div>
    </nav>
  );
}
