import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { Icon } from './Icon';
import { logoutAction, setLang } from '@/app/login/actions';
import { SPACES, type Space } from '@/lib/config';
import { HeaderMenu } from './HeaderMenu';
import { unreadCount } from '@/lib/messages';

/** IsokoX wordmark (sources: public/brand): bold geometric lowercase "isoko" and the X as a red badge, echoed by the
 *  red dot on the i. The badge alone is the app icon. `light`: for the red header (white letters, white badge, red x). */
export function Logo({ size = 26, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? '#fff' : '#111';
  const accent = light ? '#fff' : '#D9103F';
  const xc = light ? '#D9103F' : '#fff';
  return (
    <Link href="/" aria-label="IsokoX home" className="flex items-center min-h-[44px] no-underline">
      <svg viewBox="0 -47 581 150" style={{ height: Math.round(size * 1.25) }} className="w-auto max-sm:!h-[28px]" aria-hidden="true" focusable="false">
        <path fill={ink} fillRule="evenodd" d="M245 50C245 78.72 220.82 102 191 102C161.18 102 137 78.72 137 50C137 21.28 161.18 -2 191 -2C220.82 -2 245 21.28 245 50ZM221 50C221 32.33 207.57 18 191 18C174.43 18 161 32.33 161 50C161 67.67 174.43 82 191 82C207.57 82 221 67.67 221 50ZM462 50C462 78.72 437.82 102 408 102C378.18 102 354 78.72 354 50C354 21.28 378.18 -2 408 -2C437.82 -2 462 21.28 462 50ZM438 50C438 32.33 424.57 18 408 18C391.43 18 378 32.33 378 50C378 67.67 391.43 82 408 82C424.57 82 438 67.67 438 50Z" />
        <path fill={ink} d="M0 0L24 0L24 100L0 100Z" />
        <path fill={ink} d="M120.92 16.74L119.58 14.25L118.46 12.57L116.59 10.24L114.5 8.13L112.25 6.24L109.85 4.57L107.32 3.11L105.57 2.25L103.79 1.47L101.03 0.46L98.2 -0.37L95.29 -1.02L91.3 -1.64L88.23 -1.91L85.07 -2.02L78.32 -2.01L74.15 -1.79L71.12 -1.43L68.15 -0.91L65.26 -0.22L62.44 0.64L59.7 1.69L57.05 2.92L54.51 4.35L52.09 5.99L49.81 7.85L47.7 9.92L45.79 12.22L44.65 13.88L43.17 16.53L42.35 18.41L41.67 20.35L41.39 21.35L40.94 23.38L40.65 25.45L40.51 27.57L40.52 29.74L40.68 31.85L40.99 33.92L41.21 34.93L41.76 36.93L42.46 38.87L43.77 41.63L44.81 43.36L45.97 45.01L47.23 46.55L48.58 47.99L50.02 49.34L51.53 50.59L53.11 51.74L54.75 52.79L56.44 53.76L58.17 54.63L59.95 55.42L61.78 56.13L63.64 56.75L66.49 57.54L70.4 58.32L74.44 58.81L77.56 58.99L82.99 59.03L86.22 59.32L87.68 59.53L89.75 59.94L91.66 60.45L93.42 61.04L95.03 61.71L96.9 62.69L98.46 63.73L99.69 64.8L100.6 65.83L101.33 67L101.76 68.17L101.97 69.59L101.99 71.11L101.87 72.27L101.61 73.33L101.25 74.16L100.65 75.1L99.77 76.13L98.89 76.92L97.83 77.72L96.59 78.5L95.17 79.23L93.58 79.9L91.83 80.5L89.93 81.01L87.88 81.43L85.67 81.75L84.09 81.9L82.31 81.99L81.27 81.98L78.77 81.8L76.52 81.5L75.12 81.25L73.14 80.78L71.31 80.22L69.64 79.59L68.13 78.89L66.8 78.13L65.64 77.34L64.67 76.54L63.88 75.75L63.1 74.75L62.6 73.85L62.15 72.69L40.77 82.73L41.66 84.41L42.78 86.18L44.03 87.86L45.38 89.43L47.58 91.59L49.96 93.52L52.5 95.23L54.26 96.24L56.07 97.17L58.88 98.4L60.81 99.11L62.78 99.74L64.79 100.29L66.83 100.76L68.91 101.16L71.02 101.48L74.26 101.82L78.72 102.02L85.93 102.01L89.27 101.85L91.45 101.66L95.69 101.05L97.75 100.64L99.79 100.14L101.78 99.57L103.74 98.92L105.66 98.18L107.53 97.36L109.36 96.45L111.13 95.45L113.68 93.78L116.09 91.88L118.32 89.75L120.34 87.39L122.11 84.8L123.14 82.95L123.59 81.99L124.4 80.01L125.05 77.95L125.31 76.91L125.53 75.84L125.84 73.68L125.93 72.59L126 70.32L125.91 68.1L125.81 67.01L125.47 64.85L125.24 63.79L124.65 61.72L124.29 60.71L123.47 58.74L123 57.78L121.96 55.95L120.79 54.21L119.5 52.57L118.11 51.04L115.87 48.93L114.27 47.66L111.75 45.93L110 44.9L107.27 43.52L104.43 42.34L101.5 41.34L98.48 40.53L95.39 39.89L92.21 39.43L88.96 39.12L85.61 38.99L81.1 38.96L79.59 38.85L78.2 38.69L76.27 38.36L73.36 37.62L71.81 37.06L69.97 36.22L68.41 35.3L67.14 34.34L66.17 33.38L65.35 32.26L64.83 31.12L64.57 29.87L64.5 28.9L64.54 27.52L64.69 26.41L64.94 25.58L65.32 24.8L65.92 23.92L66.8 22.97L67.65 22.25L68.67 21.53L69.85 20.84L71.19 20.2L72.68 19.61L74.31 19.1L76.09 18.67L78.01 18.34L79.39 18.17L81.71 18.01L82.66 18.02L84.2 18.13L86.27 18.38L87.55 18.6L89.36 19.01L91.02 19.51L92.54 20.08L93.91 20.71L95.12 21.4L96.17 22.11L97.05 22.83L97.77 23.55L98.47 24.46L98.94 25.28L99.39 26.51Z" />
        <path fill={ink} d="M255 -46L279 -46L279 100L255 100Z" />
        <path fill={ink} d="M307.77 0L339 0L279 81.1L276 83.1L276 36.9L279 38.9Z" />
        <path fill={ink} d="M268.92 49L302.27 49L343 100L309.65 100Z" />
        <path fill={accent} d="M25.5 -32.5C25.5 -25.04 19.46 -19 12 -19C4.54 -19 -1.5 -25.04 -1.5 -32.5C-1.5 -39.96 4.54 -46 12 -46C19.46 -46 25.5 -39.96 25.5 -32.5Z" />
        <path fill={accent} d="M581 50C581 79.27 557.27 103 528 103C498.73 103 475 79.27 475 50C475 20.73 498.73 -3 528 -3C557.27 -3 581 20.73 581 50Z" />
        <path fill={xc} d="M503.07 27.74L521.84 27.74L552.93 72.26L534.16 72.26Z" />
        <path fill={xc} d="M534.16 27.74L552.93 27.74L521.84 72.26L503.07 72.26Z" />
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
