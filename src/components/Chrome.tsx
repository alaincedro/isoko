import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { Icon } from './Icon';
import { logoutAction, setLang } from '@/app/login/actions';
import { SPACES, type Space } from '@/lib/config';
import { HeaderMenu } from './HeaderMenu';
import { unreadCount } from '@/lib/messages';

/** IsokoX wordmark (sources: public/brand). A trajectory starts under the I, smiles under the whole market and
 *  climbs into the X: every journey on IsokoX ends where buyer and seller meet; the deep-red overlap is the deal.
 *  `light`: for the red header (white letters, black trajectory). */
export function Logo({ size = 26, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? '#fff' : '#111';
  const seller = light ? '#111' : '#D9103F';
  const deal = light ? '#5A0618' : '#7E0A26';
  return (
    <Link href="/" aria-label="IsokoX home" className="flex items-center min-h-[44px] no-underline">
      {/* Phones get a smaller wordmark so the Sell pill and menu still fit on a 375px screen. */}
      <svg viewBox="0 -2 739 130.6" style={{ height: Math.round(size * 1.12) }} className="w-auto max-sm:!h-[21px]" aria-hidden="true" focusable="false">
        <path fill={ink} fillRule="evenodd" d="M316 50C316 85.41 298.19 101.5 259 101.5C219.81 101.5 202 85.41 202 50C202 14.59 219.81 -1.5 259 -1.5C298.19 -1.5 316 14.59 316 50ZM297 50C297 25.59 285.12 14.5 259 14.5C232.88 14.5 221 25.59 221 50C221 74.41 232.88 85.5 259 85.5C285.12 85.5 297 74.41 297 50ZM596 50C596 85.41 578.19 101.5 539 101.5C499.81 101.5 482 85.41 482 50C482 14.59 499.81 -1.5 539 -1.5C578.19 -1.5 596 14.59 596 50ZM577 50C577 25.59 565.12 14.5 539 14.5C512.88 14.5 501 25.59 501 50C501 74.41 512.88 85.5 539 85.5C565.12 85.5 577 74.41 577 50Z" />
        <path fill={ink} d="M0 0L19 0L19 100L0 100Z" />
        <path fill={ink} d="M158.23 9.01L156.9 7.87L154.58 6.22L152.96 5.23L150.41 3.92L148.64 3.14L145.88 2.11L142.98 1.22L139.96 0.47L136.78 -0.15L133.45 -0.65L129.93 -1.03L127.46 -1.22L123.5 -1.41L120.61 -1.48L109.39 -1.48L106.5 -1.41L102.54 -1.22L100.07 -1.03L96.55 -0.65L93.22 -0.15L91.08 0.25L88.01 0.95L86.04 1.5L83.19 2.43L81.36 3.14L78.73 4.33L77.04 5.23L74.63 6.74L73.1 7.87L71.64 9.11L70.27 10.46L68.99 11.93L68.4 12.71L67.3 14.36L66.8 15.22L65.92 17.04L65.54 17.99L64.9 19.94L64.44 21.98L64.27 23.03L64.06 25.21L64.01 29.12L64.15 31.39L64.44 33.52L64.65 34.55L65.2 36.55L65.92 38.46L66.34 39.38L67.3 41.14L68.4 42.79L68.99 43.57L70.27 45.04L71.64 46.39L73.85 48.21L75.42 49.28L77.88 50.73L79.59 51.58L82.27 52.72L84.12 53.39L87.02 54.28L90.04 55.03L93.22 55.65L95.42 56L98.87 56.42L103.82 56.8L109.39 56.98L119.09 57.05L122.04 57.14L125.86 57.38L128.17 57.6L131.34 58L134.22 58.5L136.85 59.09L139.23 59.76L142.01 60.76L143.8 61.58L145.78 62.72L147.3 63.87L148.38 64.97L149.19 66.2L149.66 67.5L149.9 68.85L149.99 70.26L149.97 72.81L149.77 74.53L149.47 75.65L149.06 76.53L148.38 77.53L147.61 78.35L146.21 79.49L144.85 80.36L143.23 81.2L141.35 82L139.23 82.74L136.85 83.41L134.22 84L131.34 84.5L127.04 85.02L123.38 85.29L119.09 85.45L115 85.5L110.91 85.45L106.62 85.29L102.96 85.02L99.69 84.65L96.71 84.18L94 83.62L91.54 82.97L88.65 82L86.2 80.92L84.22 79.78L82.7 78.63L81.49 77.43L69.18 90.63L71.37 92.39L73.86 94.02L76.49 95.44L79.26 96.67L82.17 97.74L85.23 98.66L88.43 99.43L92.95 100.27L96.55 100.75L99.07 101L104.47 101.35L110.68 101.5L121 101.48L125.53 101.35L130.93 101L135.87 100.44L140.47 99.66L144.77 98.66L146.83 98.06L148.81 97.4L150.74 96.67L152.6 95.87L155.28 94.51L156.99 93.5L158.63 92.39L160.95 90.53L163.07 88.41L164.35 86.83L164.95 86L166.03 84.24L166.52 83.32L167.37 81.39L168.04 79.37L168.53 77.25L168.71 76.16L168.93 73.9L169 71.25L168.93 68.6L168.71 66.34L168.53 65.25L168.04 63.13L167.37 61.11L166.52 59.18L166.03 58.26L164.95 56.5L163.73 54.86L163.07 54.09L161.68 52.65L160.19 51.32L157.82 49.54L156.14 48.48L153.51 47.06L151.68 46.22L148.81 45.1L146.83 44.44L143.72 43.57L141.57 43.07L138.21 42.42L134.67 41.9L132.2 41.62L126.93 41.22L121 41.02L111.2 40.96L106.04 40.72L103.83 40.53L100.8 40.18L98.06 39.73L95.57 39.2L93.31 38.59L90.67 37.67L88.97 36.91L87.07 35.86L85.62 34.79L84.58 33.76L83.92 32.84L83.4 31.65L83.13 30.32L83.01 28.69L83.03 26.28L83.17 24.91L83.4 23.85L83.8 22.88L84.38 21.98L85.05 21.23L86.29 20.18L87.51 19.37L88.97 18.59L90.67 17.83L92.61 17.13L94.79 16.5L97.2 15.94L99.86 15.46L103.83 14.97L107.22 14.7L111.2 14.54L115 14.5L118.8 14.54L122.78 14.7L126.17 14.97L129.2 15.32L131.94 15.77L134.43 16.3L136.69 16.91L139.33 17.83L141.03 18.59L142.93 19.64L144.38 20.71L145.75 22.08Z" />
        <path fill={ink} d="M361 0L380 0L380 100L361 100Z" />
        <path fill={ink} d="M426.65 0L453 0L380 80.53L377 82.53L377 49.47L380 51.47Z" />
        <path fill={ink} d="M390.71 38.5L414.45 38.5L455 100L431.26 100Z" />
        <path fill={ink} d="M636 0L661.75 0L739 100L713.25 100Z" />
        <path fill={seller} d="M5.97 109.2L49.87 110.32L91.62 111.51L137.71 112.93L181.05 114.39L227.35 116.06L270.34 117.7L430.08 124.15L463.42 125.32L493.11 126.15L511.87 126.49L526.71 126.61L542.68 126.53L555.27 126.26L563.15 125.98L568.79 125.7L579.45 124.98L589.31 124.02L593.97 123.46L598.46 122.82L604.19 121.87L608.31 121.07L613.57 119.9L617.37 118.92L622.23 117.5L625.74 116.33L629.14 115.08L632.43 113.73L635.62 112.3L638.72 110.77L641.73 109.14L645.6 106.83L648.41 104.98L652.04 102.37L654.69 100.3L658.11 97.4L661.43 94.34L664.66 91.12L667.82 87.75L670.93 84.23L736 0L710.25 0L654.81 71.77L651.24 76.78L648.24 80.64L646.41 82.83L644.55 84.93L642.65 86.94L640.7 88.87L638.69 90.72L636.61 92.49L632.97 95.3L630.67 96.9L628.25 98.43L625.72 99.9L623.06 101.32L620.26 102.67L617.32 103.97L614.22 105.2L610.96 106.38L607.53 107.5L603.93 108.56L600.14 109.57L596.16 110.51L591.98 111.4L587.6 112.23L579.84 113.48L574.88 114.16L569.7 114.78L564.29 115.35L556.7 116.02L544.49 116.87L538 117.21L528.92 117.6L511.84 118.08L493.17 118.32L472.82 118.35L450.69 118.17L433.76 117.94L412.13 117.54L368.61 116.53L324.45 115.34L204.73 111.92L144.15 110.25L78.01 108.53L6.03 106.8Z" />
        <path fill={deal} d="M673.13 48.06L686 31.39L698.87 48.06L686 64.72Z" />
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
