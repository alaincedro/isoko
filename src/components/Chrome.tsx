import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { Icon } from './Icon';
import { logoutAction, setLang } from '@/app/login/actions';
import { SPACES, type Space } from '@/lib/config';
import { HeaderMenu } from './HeaderMenu';
import { unreadCount } from '@/lib/messages';

/** IsokoX wordmark (sources: public/brand), from Alain's sketch: Figtree SemiBold (SIL OFL, also used by Payaza) on
 *  Payaza's spacing; the X's arm runs left as a roof over the o (a hidden house), and the X is the accent colour.
 *  `light`: for the red header (white letters, black X). */
export function Logo({ size = 26, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? '#fff' : '#111';
  const x = light ? '#111' : '#D9103F';
  return (
    <Link href="/" aria-label="IsokoX home" className="flex items-center min-h-[44px] no-underline">
      <svg viewBox="-10 -720 2824 740" style={{ height: Math.round(size * 1.05) }} className="w-auto max-sm:!h-[24px]" aria-hidden="true" focusable="false">
        <path transform="translate(-82.8 0)" fill={ink} d="M82.8 0.0L82.8 -700.0L198.8 -700.0L198.8 0.0Z" />
        <path transform="translate(116.8 0)" fill={ink} d="M244.3 12.0Q193.7 12.0 152.0 -3.2Q110.3 -18.4 80.1 -45.8Q50.0 -73.1 34.2 -110.0L130.5 -153.0Q146.1 -125.3 175.4 -106.4Q204.6 -87.4 241.2 -87.4Q279.8 -87.4 303.2 -100.5Q326.6 -113.5 326.6 -137.8Q326.6 -160.8 308.6 -173.5Q290.5 -186.1 257.6 -194.3L210.7 -206.6Q140.2 -225.3 100.1 -264.8Q60.0 -304.4 60.0 -355.2Q60.0 -430.0 108.4 -471.0Q156.7 -512.0 248.0 -512.0Q293.9 -512.0 332.7 -498.4Q371.5 -484.8 399.2 -460.4Q426.9 -436.0 438.2 -403.3L344.8 -360.9Q335.2 -386.3 307.1 -399.8Q279.0 -413.3 245.5 -413.3Q211.1 -413.3 192.0 -398.7Q173.0 -384.0 173.0 -358.1Q173.0 -342.5 190.0 -330.4Q207.0 -318.2 239.5 -310.2L298.2 -295.6Q347.2 -283.6 378.2 -258.2Q409.1 -232.9 424.0 -201.4Q438.9 -169.9 438.9 -137.7Q438.9 -92.7 413.4 -58.8Q387.9 -24.9 344.1 -6.4Q300.3 12.0 244.3 12.0Z" />
        <path transform="translate(556.5 0)" fill={ink} d="M291.9 12.0Q216.5 12.0 158.4 -21.5Q100.2 -55.0 67.2 -114.0Q34.2 -173.0 34.2 -250.0Q34.2 -327.0 66.7 -386.0Q99.2 -445.0 157.3 -478.5Q215.4 -512.0 289.8 -512.0Q365.2 -512.0 423.3 -478.5Q481.5 -445.0 514.0 -386.0Q546.5 -327.0 546.5 -250.0Q546.5 -173.0 514.0 -114.0Q481.5 -55.0 423.9 -21.5Q366.3 12.0 291.9 12.0ZM291.9 -90.7Q333.4 -90.7 365.0 -111.1Q396.5 -131.5 414.6 -167.3Q432.7 -203.1 432.7 -250.0Q432.7 -296.9 414.6 -332.7Q396.5 -368.5 364.1 -388.9Q331.7 -409.3 290.0 -409.3Q248.3 -409.3 216.3 -388.9Q184.3 -368.5 166.1 -332.8Q148.0 -297.0 148.0 -250.1Q148.0 -203.2 166.4 -167.4Q184.8 -131.7 217.4 -111.2Q250.0 -90.7 291.9 -90.7Z" />
        <path transform="translate(1075.8 0)" fill={ink} d="M62.1 0.0L62.1 -700.0L173.7 -700.0L173.7 -298.0L361.1 -500.0L495.9 -500.0L308.3 -293.2L512.7 0.0L379.8 0.0L236.3 -212.8L173.7 -145.2L173.7 0.0Z" />
        <path transform="translate(1589.3 0)" fill={ink} d="M291.9 12.0Q216.5 12.0 158.4 -21.5Q100.2 -55.0 67.2 -114.0Q34.2 -173.0 34.2 -250.0Q34.2 -327.0 66.7 -386.0Q99.2 -445.0 157.3 -478.5Q215.4 -512.0 289.8 -512.0Q365.2 -512.0 423.3 -478.5Q481.5 -445.0 514.0 -386.0Q546.5 -327.0 546.5 -250.0Q546.5 -173.0 514.0 -114.0Q481.5 -55.0 423.9 -21.5Q366.3 12.0 291.9 12.0ZM291.9 -90.7Q333.4 -90.7 365.0 -111.1Q396.5 -131.5 414.6 -167.3Q432.7 -203.1 432.7 -250.0Q432.7 -296.9 414.6 -332.7Q396.5 -368.5 364.1 -388.9Q331.7 -409.3 290.0 -409.3Q248.3 -409.3 216.3 -388.9Q184.3 -368.5 166.1 -332.8Q148.0 -297.0 148.0 -250.1Q148.0 -203.2 166.4 -167.4Q184.8 -131.7 217.4 -111.2Q250.0 -90.7 291.9 -90.7Z" />
        <path transform="translate(2160.8 0)" fill={x} d="M10.0 0.0L261.9 -357.0L13.4 -700.0L151.8 -700.0L327.2 -450.2L501.7 -700.0L640.1 -700.0L392.1 -357.4L643.5 0.0L503.2 0.0L327.2 -262.2L150.3 0.0Z" />
        <path fill={x} d="M1617.6 -700L2174.2 -700L2286.6 -655.2L2281.4 -552.0Q2246.6 -600 2186.6 -600.0L1617.6 -600Z" />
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
