import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { Icon } from './Icon';
import { logoutAction, setLang } from '@/app/login/actions';
import { SPACES, type Space } from '@/lib/config';
import { HeaderMenu } from './HeaderMenu';
import { unreadCount } from '@/lib/messages';

/** IsokoX wordmark (sources: public/brand). Airbnb's rules: bold rounded lowercase (DM Sans Bold, SIL OFL; Airbnb's own
 *  lettering is private), tight spacing, one colour. SpaceX's X rules, mirrored: the falling stroke is a swoosh, full
 *  weight at the foot, tapering to a point that flies over "oko"; the rising stroke is cut with gaps where it crosses.
 *  `light`: all white for the red header; otherwise brand red. */
const X_SWOOSH = 'M3129.2 0.0L3120.3 -12.7L3112.8 -18.9L3071.9 -71.4L3047.7 -101.0L3022.9 -130.3L2978.2 -181.0L2951.8 -209.5L2924.9 -237.7L2876.6 -286.4L2848.3 -313.7L2819.4 -340.8L2790.1 -367.5L2760.3 -393.8L2730.0 -419.8L2699.2 -445.4L2668.0 -470.7L2636.3 -495.6L2604.2 -520.1L2571.7 -544.3L2538.8 -568.0L2505.5 -591.4L2471.7 -614.3L2437.7 -636.8L2403.2 -658.9L2368.4 -680.6L2333.2 -701.8L2297.7 -722.6L2261.8 -742.9L2225.7 -762.7L2161.7 -796.3L2124.7 -814.9L2087.5 -832.9L2050.0 -850.5L2012.2 -867.5L1974.2 -884.1L1935.9 -900.1L1868.5 -926.8L1829.6 -941.3L1790.6 -955.3L1751.4 -968.7L1712.0 -981.6L1672.5 -993.9L1632.8 -1005.5L1563.0 -1024.6L1523.0 -1034.6L1482.8 -1044.0L1412.4 -1059.0L1372.0 -1066.7L1331.5 -1073.7L1260.6 -1084.4L1220.0 -1089.6L1179.4 -1094.1L1138.8 -1098.0L1108.4 -1100.4L1067.8 -1103.0L1027.2 -1104.8L986.7 -1105.9L956.3 -1106.3L926.0 -1106.0L976.4 -1102.4L1016.7 -1098.9L1057.0 -1094.7L1097.2 -1089.9L1137.3 -1084.5L1177.4 -1078.4L1217.4 -1071.6L1257.3 -1064.2L1326.9 -1049.8L1396.2 -1033.5L1465.1 -1015.4L1533.5 -995.4L1601.4 -973.7L1668.8 -950.3L1735.6 -925.1L1773.5 -910.1L1811.2 -894.4L1876.5 -865.9L1913.5 -848.9L1950.2 -831.4L2013.8 -799.6L2049.7 -780.8L2085.4 -761.5L2147.0 -726.6L2181.7 -706.1L2216.2 -685.2L2275.6 -647.5L2309.0 -625.5L2342.1 -603.0L2399.0 -562.7L2431.0 -539.2L2462.5 -515.3L2493.7 -491.1L2524.3 -466.5L2554.6 -441.6L2584.4 -416.3L2613.7 -390.7L2642.5 -364.8L2691.8 -318.8L2719.3 -292.1L2746.2 -265.1L2792.1 -217.3L2817.5 -189.6L2842.4 -161.6L2884.7 -112.2L2908.0 -83.7L2930.7 -54.9L2952.8 -26.0L2972.0 0.0Z';
export function Logo({ size = 26, light = false }: { size?: number; light?: boolean }) {
  const col = light ? '#fff' : '#D9103F';
  return (
    <Link href="/" aria-label="IsokoX home" className="flex items-center min-h-[44px] no-underline">
      <svg viewBox="44 -1116 3097 1126" style={{ height: Math.round(size * 1.3) }} className="w-auto max-sm:!h-[30px]" aria-hidden="true" focusable="false">
        <defs>
          <mask id="isokox-x-gap" maskUnits="userSpaceOnUse" x="-5000" y="-5000" width="20000" height="20000">
            <rect x="-5000" y="-5000" width="20000" height="20000" fill="#fff" />
            <path d={X_SWOOSH} fill="#000" stroke="#000" strokeWidth="70.0" strokeLinejoin="round" />
          </mask>
        </defs>
        <g fill={col}>
          <path transform="translate(0.0 0)" d="M69.0 -0.0L69.0 -504.0L204.0 -504.0L204.0 -0.0ZM137.0 -573.0Q101.0 -573.0 77.5 -594.5Q54.0 -616.0 54.0 -649.0Q54.0 -682.0 77.5 -703.5Q101.0 -725.0 137.0 -725.0Q174.0 -725.0 197.5 -703.5Q221.0 -682.0 221.0 -649.0Q221.0 -616.0 197.5 -594.5Q174.0 -573.0 137.0 -573.0Z" />
          <path transform="translate(260.0 0)" d="M272.0 12.0Q203.0 12.0 152.0 -10.0Q101.0 -32.0 72.0 -71.0Q43.0 -110.0 39.0 -159.0L173.0 -159.0Q178.0 -140.0 190.0 -124.5Q202.0 -109.0 222.0 -100.0Q242.0 -91.0 270.0 -91.0Q297.0 -91.0 314.0 -98.5Q331.0 -106.0 339.5 -119.0Q348.0 -132.0 348.0 -146.0Q348.0 -167.0 336.0 -178.5Q324.0 -190.0 301.0 -197.0Q278.0 -204.0 245.0 -211.0Q209.0 -218.0 174.5 -228.5Q140.0 -239.0 113.0 -255.0Q86.0 -271.0 70.0 -296.0Q54.0 -321.0 54.0 -358.0Q54.0 -403.0 78.0 -438.5Q102.0 -474.0 148.0 -495.0Q194.0 -516.0 259.0 -516.0Q350.0 -516.0 403.0 -475.0Q456.0 -434.0 466.0 -362.0L339.0 -362.0Q333.0 -385.0 312.5 -398.5Q292.0 -412.0 258.0 -412.0Q222.0 -412.0 203.0 -399.0Q184.0 -386.0 184.0 -365.0Q184.0 -351.0 196.5 -340.0Q209.0 -329.0 232.0 -321.5Q255.0 -314.0 288.0 -307.0Q346.0 -295.0 390.0 -279.5Q434.0 -264.0 459.0 -235.5Q484.0 -207.0 484.0 -153.0Q484.0 -105.0 458.0 -67.5Q432.0 -30.0 384.5 -9.0Q337.0 12.0 272.0 12.0Z" />
          <path transform="translate(778.0 0)" d="M304.0 12.0Q232.0 12.0 174.5 -21.5Q117.0 -55.0 83.5 -114.5Q50.0 -174.0 50.0 -251.0Q50.0 -330.0 83.5 -389.5Q117.0 -449.0 175.0 -482.5Q233.0 -516.0 305.0 -516.0Q378.0 -516.0 435.5 -482.5Q493.0 -449.0 526.5 -389.5Q560.0 -330.0 560.0 -252.0Q560.0 -174.0 526.5 -114.5Q493.0 -55.0 435.0 -21.5Q377.0 12.0 304.0 12.0ZM304.0 -105.0Q338.0 -105.0 364.5 -121.0Q391.0 -137.0 406.5 -170.0Q422.0 -203.0 422.0 -252.0Q422.0 -301.0 406.5 -333.5Q391.0 -366.0 364.5 -382.5Q338.0 -399.0 305.0 -399.0Q273.0 -399.0 246.0 -382.5Q219.0 -366.0 203.5 -333.5Q188.0 -301.0 188.0 -252.0Q188.0 -203.0 203.5 -170.0Q219.0 -137.0 245.5 -121.0Q272.0 -105.0 304.0 -105.0Z" />
          <path transform="translate(1374.0 0)" d="M396.0 -0.0L181.0 -276.0L374.0 -504.0L533.0 -504.0L284.0 -219.0L284.0 -326.0L564.0 -0.0ZM66.0 -0.0L66.0 -720.0L201.0 -720.0L201.0 -0.0Z" />
          <path transform="translate(1896.0 0)" d="M304.0 12.0Q232.0 12.0 174.5 -21.5Q117.0 -55.0 83.5 -114.5Q50.0 -174.0 50.0 -251.0Q50.0 -330.0 83.5 -389.5Q117.0 -449.0 175.0 -482.5Q233.0 -516.0 305.0 -516.0Q378.0 -516.0 435.5 -482.5Q493.0 -449.0 526.5 -389.5Q560.0 -330.0 560.0 -252.0Q560.0 -174.0 526.5 -114.5Q493.0 -55.0 435.0 -21.5Q377.0 12.0 304.0 12.0ZM304.0 -105.0Q338.0 -105.0 364.5 -121.0Q391.0 -137.0 406.5 -170.0Q422.0 -203.0 422.0 -252.0Q422.0 -301.0 406.5 -333.5Q391.0 -366.0 364.5 -382.5Q338.0 -399.0 305.0 -399.0Q273.0 -399.0 246.0 -382.5Q219.0 -366.0 203.5 -333.5Q188.0 -301.0 188.0 -252.0Q188.0 -203.0 203.5 -170.0Q219.0 -137.0 245.5 -121.0Q272.0 -105.0 304.0 -105.0Z" />
          <path mask="url(#isokox-x-gap)" d="M2525.0 0.0L2678.0 0.0L3125.0 -700.0L2973.0 -700.0Z" />
          <path d={X_SWOOSH} />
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
