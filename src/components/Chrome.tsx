import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { Icon } from './Icon';
import { logoutAction, setLang } from '@/app/login/actions';
import { SPACES, type Space } from '@/lib/config';
import { HeaderMenu } from './HeaderMenu';
import { unreadCount } from '@/lib/messages';

/** IsokoX wordmark (sources: public/brand), from Alain's sketch: DM Sans Bold (SIL OFL; the closest open match to
 *  Airbnb Cereal, which is private) on Payaza's tight spacing. The X's falling stroke is a SpaceX-style swoosh, mirrored:
 *  a hairline tail arcing over the o (a roof that hides a house) and gathering weight into the X. `light`: red header. */
export function Logo({ size = 26, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? '#fff' : '#111';
  const x = light ? '#111' : '#D9103F';
  return (
    <Link href="/" aria-label="IsokoX home" className="flex items-center min-h-[44px] no-underline">
      <svg viewBox="-10 -750 2903 770" style={{ height: Math.round(size * 1.08) }} className="w-auto max-sm:!h-[25px]" aria-hidden="true" focusable="false">
        <path transform="translate(-69.0 0)" fill={ink} d="M69.0 -0.0L69.0 -700.0L204.0 -700.0L204.0 -0.0Z" />
        <path transform="translate(131.3 0)" fill={ink} d="M272.0 12.0Q203.0 12.0 152.0 -10.0Q101.0 -32.0 72.0 -71.0Q43.0 -110.0 39.0 -159.0L173.0 -159.0Q178.0 -140.0 190.0 -124.5Q202.0 -109.0 222.0 -100.0Q242.0 -91.0 270.0 -91.0Q297.0 -91.0 314.0 -98.5Q331.0 -106.0 339.5 -119.0Q348.0 -132.0 348.0 -146.0Q348.0 -167.0 336.0 -178.5Q324.0 -190.0 301.0 -197.0Q278.0 -204.0 245.0 -211.0Q209.0 -218.0 174.5 -228.5Q140.0 -239.0 113.0 -255.0Q86.0 -271.0 70.0 -296.0Q54.0 -321.0 54.0 -358.0Q54.0 -403.0 78.0 -438.5Q102.0 -474.0 148.0 -495.0Q194.0 -516.0 259.0 -516.0Q350.0 -516.0 403.0 -475.0Q456.0 -434.0 466.0 -362.0L339.0 -362.0Q333.0 -385.0 312.5 -398.5Q292.0 -412.0 258.0 -412.0Q222.0 -412.0 203.0 -399.0Q184.0 -386.0 184.0 -365.0Q184.0 -351.0 196.5 -340.0Q209.0 -329.0 232.0 -321.5Q255.0 -314.0 288.0 -307.0Q346.0 -295.0 390.0 -279.5Q434.0 -264.0 459.0 -235.5Q484.0 -207.0 484.0 -153.0Q484.0 -105.0 458.0 -67.5Q432.0 -30.0 384.5 -9.0Q337.0 12.0 272.0 12.0Z" />
        <path transform="translate(600.6 0)" fill={ink} d="M304.0 12.0Q232.0 12.0 174.5 -21.5Q117.0 -55.0 83.5 -114.5Q50.0 -174.0 50.0 -251.0Q50.0 -330.0 83.5 -389.5Q117.0 -449.0 175.0 -482.5Q233.0 -516.0 305.0 -516.0Q378.0 -516.0 435.5 -482.5Q493.0 -449.0 526.5 -389.5Q560.0 -330.0 560.0 -252.0Q560.0 -174.0 526.5 -114.5Q493.0 -55.0 435.0 -21.5Q377.0 12.0 304.0 12.0ZM304.0 -105.0Q338.0 -105.0 364.5 -121.0Q391.0 -137.0 406.5 -170.0Q422.0 -203.0 422.0 -252.0Q422.0 -301.0 406.5 -333.5Q391.0 -366.0 364.5 -382.5Q338.0 -399.0 305.0 -399.0Q273.0 -399.0 246.0 -382.5Q219.0 -366.0 203.5 -333.5Q188.0 -301.0 188.0 -252.0Q188.0 -203.0 203.5 -170.0Q219.0 -137.0 245.5 -121.0Q272.0 -105.0 304.0 -105.0Z" />
        <path transform="translate(1129.8 0)" fill={ink} d="M396.0 -0.0L181.0 -276.0L374.0 -504.0L533.0 -504.0L284.0 -219.0L284.0 -326.0L564.0 -0.0ZM66.0 -0.0L66.0 -720.0L201.0 -720.0L201.0 -0.0Z" />
        <path transform="translate(1679.1 0)" fill={ink} d="M304.0 12.0Q232.0 12.0 174.5 -21.5Q117.0 -55.0 83.5 -114.5Q50.0 -174.0 50.0 -251.0Q50.0 -330.0 83.5 -389.5Q117.0 -449.0 175.0 -482.5Q233.0 -516.0 305.0 -516.0Q378.0 -516.0 435.5 -482.5Q493.0 -449.0 526.5 -389.5Q560.0 -330.0 560.0 -252.0Q560.0 -174.0 526.5 -114.5Q493.0 -55.0 435.0 -21.5Q377.0 12.0 304.0 12.0ZM304.0 -105.0Q338.0 -105.0 364.5 -121.0Q391.0 -137.0 406.5 -170.0Q422.0 -203.0 422.0 -252.0Q422.0 -301.0 406.5 -333.5Q391.0 -366.0 364.5 -382.5Q338.0 -399.0 305.0 -399.0Q273.0 -399.0 246.0 -382.5Q219.0 -366.0 203.5 -333.5Q188.0 -301.0 188.0 -252.0Q188.0 -203.0 203.5 -170.0Q219.0 -137.0 245.5 -121.0Q272.0 -105.0 304.0 -105.0Z" />
        <path fill={x} d="M2277.4 0.0L2430.4 0.0L2877.4 -700.0L2725.4 -700.0Z" />
        <path fill={x} d="M1609.9 -558.7L1624.3 -566.4L1643.6 -576.1L1663.2 -585.0L1682.9 -593.3L1702.9 -600.8L1722.9 -607.8L1743.2 -614.0L1763.5 -619.6L1784.0 -624.6L1804.5 -628.9L1825.1 -632.7L1845.7 -635.8L1866.4 -638.4L1887.1 -640.3L1907.7 -641.7L1933.5 -642.6L1954.1 -642.7L1974.6 -642.3L1995.0 -641.3L2020.3 -639.3L2040.4 -637.2L2065.3 -633.7L2085.0 -630.4L2109.4 -625.6L2128.6 -621.2L2152.3 -615.0L2170.9 -609.5L2193.7 -602.0L2211.7 -595.5L2233.6 -586.8L2250.7 -579.4L2271.5 -569.5L2295.7 -556.8L2322.6 -541.0L2344.5 -526.5L2368.6 -508.7L2388.0 -492.7L2409.1 -473.3L2425.7 -455.9L2443.6 -435.0L2455.2 -419.6L2466.0 -403.9L2727.4 0.0L2883.4 0.0L2582.1 -465.6L2566.9 -486.9L2557.2 -499.1L2547.0 -511.1L2536.5 -522.6L2525.5 -533.8L2502.6 -555.0L2478.3 -574.9L2452.9 -593.3L2426.4 -610.3L2398.9 -625.9L2370.5 -640.1L2356.0 -646.7L2336.3 -654.9L2306.3 -666.2L2270.5 -677.6L2239.2 -685.9L2202.0 -693.9L2169.8 -699.3L2131.8 -703.9L2093.5 -706.6L2060.4 -707.5L2021.8 -706.8L1988.8 -704.7L1950.3 -700.6L1917.6 -695.5L1879.7 -687.8L1847.5 -679.7L1810.6 -668.5L1779.5 -657.4L1749.0 -644.9L1719.2 -631.0L1690.2 -615.6L1661.9 -598.9L1634.6 -580.8L1608.3 -561.3Z" />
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
