import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { Icon } from './Icon';
import { logoutAction, setLang } from '@/app/login/actions';
import { DEFAULT_SPACE, SPACES, type Space } from '@/lib/config';
import { SearchPill } from './Browse';
import type { SearchParams } from '@/lib/listings';
import { clientCats, loadCatalog } from '@/lib/catalog';
import { CategoryMenu } from './CategoryMenu';
import { HeaderMenu } from './HeaderMenu';
import { BottomNav } from './BottomNav';
import { Suspense } from 'react';
import { unreadCount } from '@/lib/messages';

/** IsokoX wordmark (sources: public/brand): Alain's design exactly, heavy capitals with the X's arm sweeping
 *  up-left as a swoosh. `light`: white letters with a black X (dark backgrounds); otherwise ink letters with the mint X (Accio Work palette). */
export function Logo({ size = 26, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? '#fff' : '#111';
  const x = light ? '#111' : '#13D0AA';
  return (
    <Link href="/" aria-label="IsokoX home" className="flex items-center min-h-[44px] no-underline">
      <svg viewBox="0 0 379.45 84.55" style={{ height: Math.round(size * 1.2) }} className="w-auto max-sm:!h-[26px]" aria-hidden="true" focusable="false">
        <g fill={ink}>
          <path d="M0,83.46V20.96h20.08v62.5H0Z" />
          <path d="M75.03,24.73c5.15,3.24,7.78,8.04,7.9,14.4v1.09h-18.8v-.36c0-1.82-.67-3.33-2-4.54-1.33-1.21-3.36-1.82-6.09-1.82s-4.71.39-6.13,1.18c-1.42.79-2.13,1.76-2.13,2.91,0,1.64.97,2.85,2.91,3.63,1.94.79,5.06,1.6,9.36,2.45,5.03,1.03,9.16,2.1,12.4,3.22,3.24,1.12,6.07,2.95,8.49,5.5,2.42,2.54,3.66,6,3.72,10.36,0,7.39-2.5,12.87-7.49,16.44-5,3.57-11.67,5.36-20.03,5.36-9.75,0-17.34-1.64-22.76-4.91-5.42-3.27-8.13-9.05-8.13-17.35h18.99c0,3.15.82,5.25,2.45,6.31,1.64,1.06,4.18,1.59,7.63,1.59,2.54,0,4.65-.27,6.31-.82,1.67-.54,2.5-1.67,2.5-3.36,0-1.51-.92-2.65-2.77-3.41-1.85-.76-4.86-1.56-9.04-2.41-5.09-1.09-9.3-2.23-12.63-3.41-3.33-1.18-6.24-3.13-8.72-5.86-2.48-2.73-3.72-6.42-3.72-11.08,0-6.84,2.65-11.88,7.95-15.12,5.3-3.24,12.01-4.86,20.12-4.86s14.56,1.62,19.71,4.86Z" />
          <path d="M145.34,28.13c5.88,5.51,8.81,13.54,8.81,24.07s-2.94,18.56-8.81,24.07c-5.88,5.51-14.2,8.27-24.98,8.27s-19.09-2.74-24.94-8.22c-5.85-5.48-8.77-13.52-8.77-24.12s2.92-18.64,8.77-24.12c5.84-5.48,14.16-8.22,24.94-8.22s19.11,2.76,24.98,8.27ZM110.55,38.76c-2.24,2.6-3.36,6.12-3.36,10.54v5.81c0,4.42,1.12,7.93,3.36,10.54,2.24,2.6,5.51,3.91,9.81,3.91s7.58-1.3,9.86-3.91c2.27-2.6,3.41-6.12,3.41-10.54v-5.81c0-4.42-1.13-7.93-3.41-10.54-2.27-2.6-5.56-3.91-9.86-3.91s-7.57,1.3-9.81,3.91Z" />
          <path d="M201.94,20.96h24.89l-22.44,25.71,22.89,36.79h-23.71l-12.99-22.89-10.9,8.9v13.99h-20.08V20.96h20.08v26.71l22.26-26.71Z" />
          <path d="M282.88,28.13c5.87,5.51,8.81,13.54,8.81,24.07s-2.94,18.56-8.81,24.07c-5.88,5.51-14.2,8.27-24.98,8.27s-19.09-2.74-24.94-8.22c-5.85-5.48-8.77-13.52-8.77-24.12s2.92-18.64,8.77-24.12c5.84-5.48,14.16-8.22,24.94-8.22s19.11,2.76,24.98,8.27ZM248.09,38.76c-2.24,2.6-3.36,6.12-3.36,10.54v5.81c0,4.42,1.12,7.93,3.36,10.54,2.24,2.6,5.51,3.91,9.81,3.91s7.58-1.3,9.86-3.91c2.27-2.6,3.41-6.12,3.41-10.54v-5.81c0-4.42-1.13-7.93-3.41-10.54-2.27-2.6-5.56-3.91-9.86-3.91s-7.57,1.3-9.81,3.91Z" />
        </g>
        <path transform="translate(11.9 0)" fill={x} d="M367.55,84.55h-25.42l-12.05-19.44h-.38l-12.05,19.44h-23.52l23.33-33.07c-6.69-8.57-17-19.88-31.89-30.52-15.32-10.95-30-17.27-40.67-20.96,11.26,1.44,26.31,4.51,42.89,11.35,19.9,8.21,34.42,18.71,43.8,26.69h.38l9.96-15.99h23.43l-21.15,29.52,23.33,32.98Z" />
      </svg>
    </Link>
  );
}

const spaceHref = (k: string) => `/search?space=${k}`;

/** Stays · Rent & buy · Shop as one segmented control: the three spaces read as modes of one marketplace. */
function SpaceTabs({ active, className = '' }: { active?: Space; className?: string }) {
  return (
    <nav aria-label="Browse" className={'bg-surface-muted rounded-full p-1 ' + className}>
      {SPACES.map((s) => { const on = s.key === active; return (
        <Link key={s.key} href={spaceHref(s.key)} aria-current={on ? 'page' : undefined}
          className={'flex items-center justify-center gap-2 min-h-[40px] px-3 md:px-5 rounded-full no-underline text-[14px] md:text-body whitespace-nowrap transition-all ' + (on ? 'bg-surface text-ink font-semibold shadow-pill' : 'text-mute font-medium hover:text-ink')}>
          <Icon name={s.icon} size={18} sw={on ? 2 : 1.7} />{s.label}</Link>); })}
    </nav>
  );
}

/** `className` hides an item at the widths where the header or the phone tab bar already shows it (no duplicates). */
function MenuLink({ href, icon, children, strong, badge, className = '' }: { href: string; icon: string; children: React.ReactNode; strong?: boolean; badge?: number; className?: string }) {
  return (
    <Link href={href} className={'menu-item ' + className + (strong ? ' font-semibold' : '')}>
      <Icon name={icon} size={18} className="text-mute" /><span className="flex-1">{children}</span>
      {!!badge && <span className="bg-primary text-primary-fg rounded-full text-xs font-semibold px-2 py-0.5">{badge}</span>}
    </Link>);
}
const Group = ({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) => (
  <div className={'py-1.5 border-t border-line first:border-t-0 ' + className}><div className="eyebrow px-5 pt-2 pb-1.5">{title}</div>{children}</div>);

/**
 * One header, identical on every page (Amazon, eBay, Alibaba; WCAG 3.2.3 consistent navigation): logo, the search box
 * (prefilled on results pages), Sell, Saved and Inbox, language, menu; then the space tabs and shortcuts. Phones get the
 * search box on its own row.
 */
export async function Header({ space, query }: { active?: string; space?: Space; query?: SearchParams }) {
  await loadCatalog();
  const user = await getUser();
  const { t, l } = await getT();
  const unread = user && user.role !== 'STAFF' ? await unreadCount(user.id) : 0;
  // Only browsing pages (home, search, an item, a store) highlight a space; account, posting, help… highlight none.
  const tab = space;
  const postLabel = t(tab === 'stays' ? 'postStays' : tab === 'shop' ? 'postShop' : 'post');
  return (
    <header className="md:sticky md:top-0 z-40 bg-surface/90 backdrop-blur-xl backdrop-saturate-150 border-b border-line">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3 px-4 md:px-10 h-16 md:h-[76px]">
        <div className="shrink-0"><Logo /></div>
        <div className="hidden md:flex flex-1 justify-center min-w-0"><SearchPill sp={query ?? {}} space={tab === 'stays' ? undefined : tab} /></div>
        <div className="flex items-center justify-end gap-1.5 shrink-0">
          <Link href="/post" className="hidden md:flex items-center gap-1.5 text-body font-semibold px-4 min-h-[44px] rounded-full hover:bg-surface-muted no-underline whitespace-nowrap"><Icon name="plus" size={16} sw={2.2} /><span className="xl:hidden">{tab === 'stays' ? 'Host' : 'Sell'}</span><span className="hidden xl:inline">{postLabel}</span></Link>
          {user && <>
            <Link href="/account?tab=favorites" aria-label="Saved" title="Saved" className="hidden lg:grid place-items-center w-11 h-11 rounded-full hover:bg-surface-muted"><Icon name="heart" size={20} /></Link>
            <Link href="/messages" aria-label={unread ? `Inbox, ${unread} unread` : 'Inbox'} title="Inbox" className="hidden lg:grid relative place-items-center w-11 h-11 rounded-full hover:bg-surface-muted"><Icon name="chat" size={20} />{unread > 0 && <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-white" />}</Link>
          </>}
          <form action={setLang}><input type="hidden" name="lang" value={l === 'en' ? 'rw' : 'en'} /><button className="text-sm font-semibold text-mute hover:text-ink px-3 min-h-[44px] min-w-[44px] rounded-full hover:bg-surface-muted" aria-label="Switch language">{l === 'en' ? 'RW' : 'EN'}</button></form>
          <HeaderMenu ariaLabel={user ? 'Account menu' : 'Menu'} label={<><Icon name="menu" size={16} sw={2} />
            <span className="relative w-[30px] h-[30px] rounded-full bg-ink text-white flex items-center justify-center"><Icon name="user" size={16} sw={2} />{unread > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-fg text-micro font-bold grid place-items-center ring-2 ring-white" aria-label={`${unread} unread messages`}>{unread > 9 ? '9+' : unread}</span>}</span></>}>
            {user ? (<>
              <Group title="Inbox" className="hidden md:block lg:hidden"><MenuLink href="/messages" icon="chat" strong badge={unread}>Messages</MenuLink></Group>
              <Group title="Buying & booking">
                <MenuLink href="/account?tab=trips" icon="suitcase">Trips</MenuLink>
                <MenuLink href="/account?tab=bids" icon="gavel">Bids &amp; watchlist</MenuLink>
                <MenuLink href="/account?tab=favorites" icon="heart" className="hidden md:flex lg:hidden">Favourites</MenuLink>
                <MenuLink href="/searches" icon="bell">Saved searches</MenuLink>
                <MenuLink href="/account?tab=payments" icon="shield">Protected payments</MenuLink>
                <MenuLink href="/account?tab=requests" icon="list">My requests</MenuLink>
              </Group>
              <Group title="Hosting & selling">
                <MenuLink href="/post?format=auction" icon="clock">Start an auction</MenuLink>
                <MenuLink href="/account?mode=hosting&tab=listings" icon="list">My listings</MenuLink>
                <MenuLink href="/account?mode=hosting&tab=reservations" icon="calendar">Reservations</MenuLink>
                <MenuLink href="/account?mode=hosting&tab=business" icon="building">My business store</MenuLink>
                {user.agent?.status === 'APPROVED' ? <MenuLink href="/agent" icon="users">Agent dashboard</MenuLink> : <MenuLink href="/agents" icon="users">Become an agent</MenuLink>}
              </Group>
              <Group title="Discover" className="xl:hidden">
                <MenuLink href="/categories" icon="grid" className="md:hidden">All categories</MenuLink>
                <MenuLink href="/search?tag=deals" icon="zap" className="xl:hidden">Deals</MenuLink>
                <MenuLink href="/search?format=auction&sort=ending" icon="gavel" className="lg:hidden">{t('liveAuctions')}</MenuLink>
                <MenuLink href="/businesses" icon="shop" className="lg:hidden">{t('businesses')}</MenuLink>
                <MenuLink href="/request" icon="send" className="lg:hidden">{t('request')}</MenuLink>
              </Group>
              <Group title="Account">
                <MenuLink href="/account?tab=settings" icon="user">Profile &amp; settings</MenuLink>
                <MenuLink href="/guide" icon="info">How IsokoX works</MenuLink>
                <MenuLink href="/help" icon="mail">{t('help')}</MenuLink>
                <form action={logoutAction}><button className="menu-item w-[calc(100%-16px)] text-left"><Icon name="send" size={18} className="text-mute" /><span>Log out</span></button></form>
              </Group>
            </>) : (<>
              <div className="px-4 pt-2 pb-3"><Link href="/login" className="btn btn-primary w-full">{t('login')}</Link></div>
              <Group title="Discover" className="xl:hidden">
                <MenuLink href="/categories" icon="grid" className="md:hidden">All categories</MenuLink>
                <MenuLink href="/search?tag=deals" icon="zap" className="xl:hidden">Deals</MenuLink>
                <MenuLink href="/search?format=auction&sort=ending" icon="gavel" className="lg:hidden">{t('liveAuctions')}</MenuLink>
                <MenuLink href="/businesses" icon="shop" className="lg:hidden">{t('businesses')}</MenuLink>
                <MenuLink href="/request" icon="send" className="lg:hidden">{t('request')}</MenuLink>
              </Group>
              <Group title="Earn with IsokoX">
                <MenuLink href="/agents" icon="users">Become an agent</MenuLink>
              </Group>
              <Group title="Support">
                <MenuLink href="/guide" icon="info">How IsokoX works</MenuLink>
                <MenuLink href="/help" icon="mail">{t('help')}</MenuLink>
              </Group>
            </>)}
          </HeaderMenu>
        </div>
      </div>
      <div className="relative hidden md:flex max-w-[1440px] mx-auto px-10 pb-3 items-center justify-between gap-4">
        <SpaceTabs active={tab} className="flex" />
        <nav aria-label="Shortcuts" className="flex items-center gap-0.5 text-[14px] font-medium">
          <Suspense><CategoryMenu initial={tab ?? DEFAULT_SPACE} spaces={SPACES.map(({ key, label, icon, blurb }) => ({ key, label, icon, blurb }))} cats={clientCats().map(({ slug, space, name, icon, subs }) => ({ slug, space, name, icon, subs }))} /></Suspense>
          {([['/search?tag=deals', 'zap', 'Deals'], ['/search?format=auction&sort=ending', 'gavel', t('liveAuctions')], ['/request', 'send', t('request')], ['/businesses', 'shop', t('businesses')]] as const).map(([h, i, label], n) => (
            <Link key={h} href={h} className={(n === 0 ? 'hidden xl:flex' : 'hidden lg:flex') + ' items-center gap-1.5 px-3 min-h-[40px] rounded-full text-mute hover:text-ink hover:bg-surface-muted no-underline whitespace-nowrap'}><Icon name={i} size={16} />{label}</Link>))}
        </nav>
      </div>
      <div className="md:hidden px-4 pb-3 flex flex-col gap-3"><SearchPill sp={query ?? {}} space={tab === 'stays' ? undefined : tab} /><SpaceTabs active={tab} className="grid grid-cols-3" /></div>
    </header>
  );
}

export function Footer() {
  const col = (title: string, items: [string, string][]) => (
    <div>
      <div className="eyebrow mb-4">{title}</div>
      <div className="flex flex-col gap-3 text-body">{items.map(([h, t]) => <Link key={h + t} href={h} className="text-ink/80 hover:text-ink no-underline w-fit">{t}</Link>)}</div>
    </div>
  );
  return (
    <footer className="bg-surface-muted border-t border-line px-5 md:px-10 pt-14 pb-28 md:pb-8 mt-20">
      <div className="max-w-[1280px] mx-auto grid gap-10 lg:grid-cols-[1.3fr_3fr]">
        <div className="flex flex-col gap-4 items-start">
          <Logo size={22} />
          <p className="text-body text-mute leading-relaxed max-w-[300px]">Stays, homes, land, vehicles and products from people and verified businesses across Rwanda.</p>
          <div className="text-sm text-mute">Kigali, Rwanda · Mon–Sat 08:00–19:00</div>
        </div>
        <div className="lg:justify-self-end">
          {col('Business & pricing', [['/businesses/new', 'Open a business store'], ['/pricing', 'What IsokoX costs'], ['/legal/protect', 'IsokoX Protect']])}
        </div>
      </div>
      <div className="max-w-[1280px] mx-auto mt-12 pt-6 border-t border-line flex flex-wrap justify-between gap-3 text-sm text-mute">
        <span className="flex flex-wrap gap-x-4 gap-y-1">© {new Date().getFullYear()} IsokoX<Link href="/legal/terms" className="hover:text-ink">Terms</Link><Link href="/legal/privacy" className="hover:text-ink">Privacy</Link><Link href="/legal/sellers" className="hover:text-ink">Seller terms</Link></span>
        <span>English · Kinyarwanda · RWF</span>
      </div>
    </footer>
  );
}

/**
 * Staff accounts work only in the admin console. They can't browse, buy, sell or bid: every public page sends them to
 * /admin, except the case pages the console links to (`staffView`: a listing, product, store, auction, protected
 * payment or booking), which they see read-only under a slim staff bar.
 */
export async function Shell({ children, active, space, query, staffView }: { children: React.ReactNode; active?: string; space?: Space; query?: SearchParams; staffView?: boolean }) {
  const user = await getUser();
  if (user?.role === 'STAFF') {
    if (!staffView) redirect('/admin');
    return (<><StaffBar />{children}</>);
  }
  const unread = user ? await unreadCount(user.id) : 0;
  // Skip link (WCAG 2.4.1): keyboard and screen-reader users jump past the header to the page.
  return (<><a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-ink focus:text-white focus:rounded-full focus:px-5 focus:py-3 focus:font-semibold">Skip to content</a>
    <Header active={active} space={space} query={query} /><div id="content" tabIndex={-1} className="outline-none">{children}</div><Footer />
    <Suspense><BottomNav signedIn={!!user} unread={unread} sellLabel={space === 'stays' ? 'Host' : 'Sell'} /></Suspense></>);
}
function StaffBar() {
  return (
    <div className="sticky top-0 z-40 bg-ink text-white">
      <div className="max-w-[1440px] mx-auto px-4 md:px-10 min-h-[56px] flex items-center justify-between gap-3">
        <span className="text-sm"><b>Staff view</b><span className="hidden sm:inline text-white/75"> · read-only. Staff accounts can&apos;t buy, sell, bid or book.</span></span>
        <Link href="/admin" className="rounded-full bg-surface text-ink px-4 min-h-[40px] flex items-center text-sm font-semibold no-underline whitespace-nowrap">Back to admin console</Link>
      </div>
    </div>);
}
