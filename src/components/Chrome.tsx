import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { Icon } from './Icon';
import { logoutAction, setLang } from '@/app/login/actions';
import { SPACES, type Space } from '@/lib/config';
import { HeaderMenu } from './HeaderMenu';
import { unreadCount } from '@/lib/messages';

/** IsokoX wordmark (sources: public/brand), Alain's design: heavy capitals with the X's arm sweeping up-left as a
 *  swoosh. Refined: X lifted onto the baseline, a little closer to the O, ~5% heavier, room above the tip.
 *  `light`: for the red header (white letters, black X); otherwise ink letters with a red X. */
export function Logo({ size = 26, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? '#fff' : '#111';
  const x = light ? '#111' : '#D9103F';
  return (
    <Link href="/" aria-label="IsokoX home" className="flex items-center min-h-[44px] no-underline">
      <svg viewBox="-1 -4 377.6 89.6" style={{ height: Math.round(size * 1.25) }} className="w-auto max-sm:!h-[28px]" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id="isokox-x-clip"><rect x="200" y="-20" width="200" height="103.46" /></clipPath>
        </defs>
        <g fill={ink}>
          <path d="M0,83.46V20.96h20.08v62.5H0Z" />
          <path d="M75.03,24.73c5.15,3.24,7.78,8.04,7.9,14.4v1.09h-18.8v-.36c0-1.82-.67-3.33-2-4.54-1.33-1.21-3.36-1.82-6.09-1.82s-4.71.39-6.13,1.18c-1.42.79-2.13,1.76-2.13,2.91,0,1.64.97,2.85,2.91,3.63,1.94.79,5.06,1.6,9.36,2.45,5.03,1.03,9.16,2.1,12.4,3.22,3.24,1.12,6.07,2.95,8.49,5.5,2.42,2.54,3.66,6,3.72,10.36,0,7.39-2.5,12.87-7.49,16.44-5,3.57-11.67,5.36-20.03,5.36-9.75,0-17.34-1.64-22.76-4.91-5.42-3.27-8.13-9.05-8.13-17.35h18.99c0,3.15.82,5.25,2.45,6.31,1.64,1.06,4.18,1.59,7.63,1.59,2.54,0,4.65-.27,6.31-.82,1.67-.54,2.5-1.67,2.5-3.36,0-1.51-.92-2.65-2.77-3.41-1.85-.76-4.86-1.56-9.04-2.41-5.09-1.09-9.3-2.23-12.63-3.41-3.33-1.18-6.24-3.13-8.72-5.86-2.48-2.73-3.72-6.42-3.72-11.08,0-6.84,2.65-11.88,7.95-15.12,5.3-3.24,12.01-4.86,20.12-4.86s14.56,1.62,19.71,4.86Z" />
          <path d="M145.34,28.13c5.88,5.51,8.81,13.54,8.81,24.07s-2.94,18.56-8.81,24.07c-5.88,5.51-14.2,8.27-24.98,8.27s-19.09-2.74-24.94-8.22c-5.85-5.48-8.77-13.52-8.77-24.12s2.92-18.64,8.77-24.12c5.84-5.48,14.16-8.22,24.94-8.22s19.11,2.76,24.98,8.27ZM110.55,38.76c-2.24,2.6-3.36,6.12-3.36,10.54v5.81c0,4.42,1.12,7.93,3.36,10.54,2.24,2.6,5.51,3.91,9.81,3.91s7.58-1.3,9.86-3.91c2.27-2.6,3.41-6.12,3.41-10.54v-5.81c0-4.42-1.13-7.93-3.41-10.54-2.27-2.6-5.56-3.91-9.86-3.91s-7.57,1.3-9.81,3.91Z" />
          <path d="M201.94,20.96h24.89l-22.44,25.71,22.89,36.79h-23.71l-12.99-22.89-10.9,8.9v13.99h-20.08V20.96h20.08v26.71l22.26-26.71Z" />
          <path d="M282.88,28.13c5.87,5.51,8.81,13.54,8.81,24.07s-2.94,18.56-8.81,24.07c-5.88,5.51-14.2,8.27-24.98,8.27s-19.09-2.74-24.94-8.22c-5.85-5.48-8.77-13.52-8.77-24.12s2.92-18.64,8.77-24.12c5.84-5.48,14.16-8.22,24.94-8.22s19.11,2.76,24.98,8.27ZM248.09,38.76c-2.24,2.6-3.36,6.12-3.36,10.54v5.81c0,4.42,1.12,7.93,3.36,10.54,2.24,2.6,5.51,3.91,9.81,3.91s7.58-1.3,9.86-3.91c2.27-2.6,3.41-6.12,3.41-10.54v-5.81c0-4.42-1.13-7.93-3.41-10.54-2.27-2.6-5.56-3.91-9.86-3.91s-7.57,1.3-9.81,3.91Z" />
        </g>
        <g clipPath="url(#isokox-x-clip)">
          <path transform="translate(7 -1.09)" fill={x} stroke={x} strokeWidth={1} strokeLinejoin="round" d="M367.55,84.55h-25.42l-12.05-19.44h-.38l-12.05,19.44h-23.52l23.33-33.07c-6.69-8.57-17-19.88-31.89-30.52-15.32-10.95-30-17.27-40.67-20.96,11.26,1.44,26.31,4.51,42.89,11.35,19.9,8.21,34.42,18.71,43.8,26.69h.38l9.96-15.99h23.43l-21.15,29.52,23.33,32.98Z" />
        </g>
      </svg>
    </Link>
  );
}

const spaceHref = (k: string) => `/?space=${k}`;

/** Stays · Rent & buy · Shop, Airbnb-style (icon over label, underline on the active one). */
function SpaceTabs({ active, className = '' }: { active?: Space; className?: string }) {
  return (
    <nav aria-label="Browse" className={className}>
      {SPACES.map((s) => { const on = s.key === active; return (
        <Link key={s.key} href={spaceHref(s.key)} aria-current={on ? 'page' : undefined}
          className={'group flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 min-h-[44px] px-2 md:px-4 pt-2 pb-2.5 no-underline border-b-2 transition-colors ' + (on ? 'border-white text-white' : 'border-transparent text-white/90 hover:text-white hover:border-white/50')}>
          <Icon name={s.icon} size={24} sw={on ? 2 : 1.6} /><span className={'text-[13px] md:text-[15px] whitespace-nowrap ' + (on ? 'font-semibold' : 'font-medium')}>{s.label}</span></Link>); })}
    </nav>
  );
}

export async function Header({ space, search }: { active?: string; space?: Space; search?: React.ReactNode }) {
  const user = await getUser();
  const { t, l } = await getT();
  const unread = user && user.role !== 'STAFF' ? await unreadCount(user.id) : 0;
  // Only browsing pages (home, search, an item, a store) underline a tab; account, posting, help… underline none.
  const tab = space;
  const item = 'flex items-center gap-3 px-4 py-2.5 min-h-[44px] no-underline hover:bg-wash';
  const hr = <hr className="my-2 border-line" />;
  return (
    <header className="bg-brand">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3 px-4 md:px-10 pt-3 md:pt-0 md:h-20">
        <div className="md:flex-1"><Logo light /></div>
        <SpaceTabs active={tab} className="hidden md:flex gap-2 self-end" />
        <div className="md:flex-1 flex items-center justify-end gap-1">
          {/* Phones: a compact "Sell" pill (Jiji keeps Sell in reach on every screen); wider screens show the full label. */}
          <Link href="/post" aria-label={t(tab === 'stays' ? 'postStays' : tab === 'shop' ? 'postShop' : 'post')} className="sm:hidden flex items-center gap-1 text-sm font-semibold text-brand bg-white px-3 min-h-[36px] rounded-full no-underline"><Icon name="plus" size={14} sw={2.6} />{tab === 'stays' ? 'Host' : 'Sell'}</Link>
          <Link href="/post" className="hidden sm:flex items-center text-[15px] font-semibold text-white px-3.5 min-h-[44px] rounded-full hover:bg-white/15 no-underline">{t(tab === 'stays' ? 'postStays' : tab === 'shop' ? 'postShop' : 'post')}</Link>
          <form action={setLang}><input type="hidden" name="lang" value={l === 'en' ? 'rw' : 'en'} /><button className="text-sm font-semibold text-white px-3 min-h-[44px] min-w-[44px] rounded-full hover:bg-white/15" aria-label="Switch language">{l === 'en' ? 'RW' : 'EN'}</button></form>
          <HeaderMenu ariaLabel={user ? 'Account menu' : 'Menu'} label={<><Icon name="menu" size={16} sw={2} />
            <span className="relative w-[30px] h-[30px] rounded-full bg-[#717171] flex items-center justify-center"><Icon name="user" size={18} stroke="#fff" sw={2} />{unread > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[11px] font-bold grid place-items-center ring-2 ring-white" aria-label={`${unread} unread messages`}>{unread > 9 ? '9+' : unread}</span>}</span></>}>
            {user ? (<>
              <Link href="/messages" className={item + ' font-semibold'}><span className="flex-1">Messages</span>{unread > 0 && <span className="bg-brand text-white rounded-full text-xs font-semibold px-2 py-0.5">{unread}</span>}</Link>
              {hr}
              <div className="px-4 pt-1.5 pb-2 text-xs font-semibold text-mute">USING ISOKOX</div>
              <Link href="/account?tab=trips" className={item + ' font-semibold'}>Trips</Link>
              <Link href="/account?tab=bids" className={item + ' font-semibold'}>Bids &amp; watchlist</Link>
              <Link href="/account?tab=favorites" className={item + ' font-semibold'}>Favourites</Link>
              <Link href="/account?tab=payments" className={item}>Protected payments</Link>
              <Link href="/account?tab=requests" className={item}>My requests</Link>
              {hr}
              <div className="px-4 pt-1.5 pb-2 text-xs font-semibold text-mute">HOSTING &amp; SELLING</div>
              <Link href="/post" className={item + ' font-semibold'}>{t('post')}</Link>
              <Link href="/post?format=auction" className={item}>Start an auction</Link>
              <Link href="/account?mode=hosting" className={item}><span className="flex-1">Manage listings &amp; store</span><Icon name="swap" size={18} /></Link>
              {hr}
              <Link href="/search?format=auction&sort=ending" className={item}>{t('liveAuctions')}</Link>
              <Link href="/businesses" className={item}>{t('businesses')}</Link>
              <Link href="/request" className={item}>{t('request')}</Link>
              {user.agent?.status === 'APPROVED' ? <Link href="/agent" className={item}>Agent dashboard</Link> : <Link href="/agents" className={item}>Become an agent</Link>}
              {hr}
              <Link href="/account?tab=settings" className={item}>Profile &amp; settings</Link>
              <Link href="/guide" className={item}>How IsokoX works</Link>
              <Link href="/help" className={item}>{t('help')}</Link>
              <form action={logoutAction}><button className={item + ' w-full text-left'}>Log out</button></form>
            </>) : (<>
              <Link href="/login" className={item + ' font-semibold'}>{t('login')}</Link>
              {hr}
              <Link href="/search?format=auction&sort=ending" className={item}>{t('liveAuctions')}</Link>
              <Link href="/post" className={item}>{t('post')}</Link>
              <Link href="/businesses" className={item}>{t('businesses')}</Link>
              <Link href="/agents" className={item}>Become an agent</Link>
              <Link href="/request" className={item}>{t('request')}</Link>
              <Link href="/guide" className={item}>How IsokoX works</Link>
              <Link href="/help" className={item}>{t('help')}</Link>
            </>)}
          </HeaderMenu>
        </div>
      </div>
      <SpaceTabs active={tab} className="md:hidden grid grid-cols-3 px-2 mt-1" />
      {search && <div className="flex justify-center px-4 pt-3 pb-5 md:pt-4 md:pb-6">{search}</div>}
    </header>
  );
}

export function Footer() {
  const col = (title: string, items: [string, string][]) => (
    <div>
      <div className="font-semibold text-sm mb-3">{title}</div>
      <div className="flex flex-col gap-3 text-sm text-[#484848]">{items.map(([h, t]) => <Link key={h + t} href={h}>{t}</Link>)}</div>
    </div>
  );
  return (
    <footer className="bg-wash px-5 md:px-10 pt-12 pb-8 mt-12">
      <div className="max-w-[1280px] mx-auto grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-8">
        {col('Explore', [...SPACES.map((x) => [spaceHref(x.key), x.label] as [string, string]), ['/businesses', 'Businesses']])}
        {col('Sell or Rent on IsokoX', [['/post', 'List for free'], ['/post?format=auction', 'Start an auction'], ['/businesses/new', 'Open a business store'], ['/account?mode=hosting&tab=listings', 'Promote a listing'], ['/agents', 'Become an agent']])}
        {col('Support', [['/request', 'Request an item'], ['/pricing', 'What IsokoX costs'], ['/guide', 'How IsokoX works'], ['/help', 'Help centre'], ['/account', 'My account']])}
        <div><div className="font-semibold text-sm mb-3">Visit us</div><div className="text-sm text-[#484848] leading-relaxed">Kigali, Rwanda<br />Mon–Sat · 08:00–19:00</div></div>
      </div>
      <div className="max-w-[1280px] mx-auto mt-8 pt-6 border-t border-line flex flex-wrap justify-between gap-3 text-sm text-mute">
        <span>© {new Date().getFullYear()} IsokoX · <Link href="/legal/terms">Terms</Link> · <Link href="/legal/privacy">Privacy</Link> · <Link href="/legal/protect">IsokoX Protect</Link> · <Link href="/legal/sellers">Seller terms</Link></span>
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
export async function Shell({ children, active, space, search, staffView }: { children: React.ReactNode; active?: string; space?: Space; search?: React.ReactNode; staffView?: boolean }) {
  const user = await getUser();
  if (user?.role === 'STAFF') {
    if (!staffView) redirect('/admin');
    return (<><StaffBar />{children}</>);
  }
  return (<><Header active={active} space={space} search={search} />{children}<Footer /></>);
}
function StaffBar() {
  return (
    <div className="sticky top-0 z-40 bg-ink text-white">
      <div className="max-w-[1440px] mx-auto px-4 md:px-10 min-h-[56px] flex items-center justify-between gap-3">
        <span className="text-sm"><b>Staff view</b><span className="hidden sm:inline text-white/75"> · read-only. Staff accounts can&apos;t buy, sell, bid or book.</span></span>
        <Link href="/admin" className="rounded-full bg-white text-ink px-4 min-h-[40px] flex items-center text-sm font-semibold no-underline whitespace-nowrap">Back to admin console</Link>
      </div>
    </div>);
}
