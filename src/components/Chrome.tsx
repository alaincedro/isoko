import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { Icon } from './Icon';
import { logoutAction, setLang } from '@/app/login/actions';
import { SPACES, type Space } from '@/lib/config';
import { HeaderMenu } from './HeaderMenu';
import { unreadCount } from '@/lib/messages';

/** IsokoX wordmark (sources: public/brand). Custom geometric capitals; one accent: the rising stroke of the X.
 *  `light`: for the red header (white letters, black accent stroke). */
export function Logo({ size = 26, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? '#fff' : '#111';
  const accent = light ? '#111' : '#D9103F';
  return (
    <Link href="/" aria-label="IsokoX home" className="flex items-center min-h-[44px] no-underline">
      {/* Phones get a smaller wordmark so the Sell pill and menu still fit on a 375px screen. */}
      <svg viewBox="0 -1.5 723 103" style={{ height: Math.round(size * 0.85) }} className="w-auto max-sm:!h-[17px]" aria-hidden="true" focusable="false">
        <path fill={ink} fillRule="evenodd" d="M310 50C310 85.41 292.19 101.5 253 101.5C213.81 101.5 196 85.41 196 50C196 14.59 213.81 -1.5 253 -1.5C292.19 -1.5 310 14.59 310 50ZM291 50C291 25.59 279.12 14.5 253 14.5C226.88 14.5 215 25.59 215 50C215 74.41 226.88 85.5 253 85.5C279.12 85.5 291 74.41 291 50ZM590 50C590 85.41 572.19 101.5 533 101.5C493.81 101.5 476 85.41 476 50C476 14.59 493.81 -1.5 533 -1.5C572.19 -1.5 590 14.59 590 50ZM571 50C571 25.59 559.12 14.5 533 14.5C506.88 14.5 495 25.59 495 50C495 74.41 506.88 85.5 533 85.5C559.12 85.5 571 74.41 571 50Z" />
        <path fill={ink} d="M0 0L19 0L19 100L0 100Z" />
        <path fill={ink} d="M152.23 9.01L150.9 7.87L148.58 6.22L146.96 5.23L144.41 3.92L142.64 3.14L139.88 2.11L136.98 1.22L133.96 0.47L130.78 -0.15L127.45 -0.65L123.93 -1.03L121.46 -1.22L117.5 -1.41L114.61 -1.48L103.39 -1.48L100.5 -1.41L96.54 -1.22L94.07 -1.03L90.55 -0.65L87.22 -0.15L85.08 0.25L82.01 0.95L80.04 1.5L77.19 2.43L75.36 3.14L72.73 4.33L71.04 5.23L68.63 6.74L67.1 7.87L65.64 9.11L64.27 10.46L62.99 11.93L62.4 12.71L61.3 14.36L60.8 15.22L59.92 17.04L59.54 17.99L58.9 19.94L58.44 21.98L58.27 23.03L58.06 25.21L58.01 29.12L58.15 31.39L58.44 33.52L58.65 34.55L59.2 36.55L59.92 38.46L60.34 39.38L61.3 41.14L62.4 42.79L62.99 43.57L64.27 45.04L65.64 46.39L67.85 48.21L69.42 49.28L71.88 50.73L73.59 51.58L76.27 52.72L78.12 53.39L81.02 54.28L84.04 55.03L87.22 55.65L89.42 56L92.87 56.42L97.82 56.8L103.39 56.98L113.09 57.05L116.04 57.14L119.86 57.38L122.17 57.6L125.34 58L128.22 58.5L130.85 59.09L133.23 59.76L136.01 60.76L137.8 61.58L139.78 62.72L141.3 63.87L142.38 64.97L143.19 66.2L143.66 67.5L143.9 68.85L143.99 70.26L143.97 72.81L143.77 74.53L143.47 75.65L143.06 76.53L142.38 77.53L141.61 78.35L140.21 79.49L138.85 80.36L137.23 81.2L135.35 82L133.23 82.74L130.85 83.41L128.22 84L125.34 84.5L121.04 85.02L117.38 85.29L113.09 85.45L109 85.5L104.91 85.45L100.62 85.29L96.96 85.02L93.69 84.65L90.71 84.18L88 83.62L85.54 82.97L82.65 82L80.2 80.92L78.22 79.78L76.7 78.63L75.49 77.43L63.18 90.63L65.37 92.39L67.86 94.02L70.49 95.44L73.26 96.67L76.17 97.74L79.23 98.66L82.43 99.43L86.95 100.27L90.55 100.75L93.07 101L98.47 101.35L104.68 101.5L115 101.48L119.53 101.35L124.93 101L129.87 100.44L134.47 99.66L138.77 98.66L140.83 98.06L142.81 97.4L144.74 96.67L146.6 95.87L149.28 94.51L150.99 93.5L152.63 92.39L154.95 90.53L157.07 88.41L158.35 86.83L158.95 86L160.03 84.24L160.52 83.32L161.37 81.39L162.04 79.37L162.53 77.25L162.71 76.16L162.93 73.9L163 71.25L162.93 68.6L162.71 66.34L162.53 65.25L162.04 63.13L161.37 61.11L160.52 59.18L160.03 58.26L158.95 56.5L157.73 54.86L157.07 54.09L155.68 52.65L154.19 51.32L151.82 49.54L150.14 48.48L147.51 47.06L145.68 46.22L142.81 45.1L140.83 44.44L137.72 43.57L135.57 43.07L132.21 42.42L128.67 41.9L126.2 41.62L120.93 41.22L115 41.02L105.2 40.96L100.04 40.72L97.83 40.53L94.8 40.18L92.06 39.73L89.57 39.2L87.31 38.59L84.67 37.67L82.97 36.91L81.07 35.86L79.62 34.79L78.58 33.76L77.92 32.84L77.4 31.65L77.13 30.32L77.01 28.69L77.03 26.28L77.17 24.91L77.4 23.85L77.8 22.88L78.38 21.98L79.05 21.23L80.29 20.18L81.51 19.37L82.97 18.59L84.67 17.83L86.61 17.13L88.79 16.5L91.2 15.94L93.86 15.46L97.83 14.97L101.22 14.7L105.2 14.54L109 14.5L112.8 14.54L116.78 14.7L120.17 14.97L123.2 15.32L125.94 15.77L128.43 16.3L130.69 16.91L133.33 17.83L135.03 18.59L136.93 19.64L138.38 20.71L139.75 22.08Z" />
        <path fill={ink} d="M355 0L374 0L374 100L355 100Z" />
        <path fill={ink} d="M420.65 0L447 0L374 80.53L371 82.53L371 49.47L374 51.47Z" />
        <path fill={ink} d="M384.71 38.5L408.45 38.5L449 100L425.26 100Z" />
        <path fill={ink} d="M620 0L645.75 0L723 100L697.25 100Z" />
        <path fill={accent} d="M694.25 0L720 0L642.75 100L617 100Z" />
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
