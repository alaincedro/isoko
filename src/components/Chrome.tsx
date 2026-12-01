import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { Icon } from './Icon';
import { logoutAction, setLang } from '@/app/login/actions';
import { SPACES, type Space } from '@/lib/config';
import { HeaderMenu } from './HeaderMenu';
import { unreadCount } from '@/lib/messages';

/** IsokoX logo (sources: public/brand), built on Payaza's proportions: a red circle holding a line-drawn house whose dot
 *  is a price-tag hole, beside "isokox" in Metropolis SemiBold (SIL OFL). `light`: for the red header. */
export function Logo({ size = 26, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? '#fff' : '#111';
  const disc = light ? '#fff' : '#D9103F';
  const mark = light ? '#D9103F' : '#111';
  return (
    <Link href="/" aria-label="IsokoX home" className="flex items-center min-h-[44px] no-underline">
      <svg viewBox="0 0 162.26 40" style={{ height: Math.round(size * 1.3) }} className="w-auto max-sm:!h-[28px]" aria-hidden="true" focusable="false">
        <circle cx="20.00" cy="20.00" r="20.00" fill={disc} />
        <g>
        <path d="M20.00 11.15L27.75 19.66L27.75 29.65L12.25 29.65L12.25 19.66Z" fill="none" stroke={mark} strokeWidth="3.70" strokeLinejoin="round" />
        <circle cx="20.00" cy="20.06" r="1.85" fill={mark} />
        </g>
        <g transform="translate(48.60 0)">
        <path transform="translate(-2.33 26.70) scale(0.03946)" fill={ink} d="M129.0 -595.0C167.0 -595.0 198.0 -628.0 198.0 -665.0C198.0 -702.0 167.0 -734.0 129.0 -734.0C90.0 -734.0 59.0 -702.0 59.0 -665.0C59.0 -628.0 90.0 -595.0 129.0 -595.0ZM67.0 -0.0L189.0 -0.0L189.0 -517.0L67.0 -517.0Z" />
        <path transform="translate(5.65 26.70) scale(0.03946)" fill={ink} d="M258.0 12.0C379.0 12.0 461.0 -52.0 461.0 -151.0C461.0 -259.0 367.0 -289.0 280.0 -313.0C201.0 -336.0 174.0 -346.0 174.0 -379.0C174.0 -408.0 207.0 -425.0 250.0 -425.0C295.0 -425.0 348.0 -409.0 397.0 -378.0L448.0 -467.0C392.0 -504.0 321.0 -529.0 250.0 -529.0C135.0 -529.0 55.0 -463.0 55.0 -366.0C56.0 -274.0 127.0 -242.0 239.0 -213.0C298.0 -197.0 343.0 -184.0 343.0 -144.0C343.0 -112.0 309.0 -91.0 260.0 -91.0C195.0 -91.0 137.0 -115.0 87.0 -151.0L32.0 -66.0C94.0 -16.0 179.0 12.0 258.0 12.0Z" />
        <path transform="translate(23.69 26.70) scale(0.03946)" fill={ink} d="M317.0 12.0C467.0 12.0 594.0 -112.0 594.0 -259.0C594.0 -406.0 467.0 -529.0 317.0 -529.0C167.0 -529.0 40.0 -406.0 40.0 -259.0C40.0 -112.0 167.0 12.0 317.0 12.0ZM317.0 -92.0C231.0 -92.0 159.0 -168.0 159.0 -259.0C159.0 -349.0 231.0 -425.0 317.0 -425.0C402.0 -425.0 474.0 -349.0 474.0 -259.0C474.0 -168.0 402.0 -92.0 317.0 -92.0Z" />
        <path transform="translate(45.99 26.70) scale(0.03946)" fill={ink} d="M555.0 -517.0L411.0 -517.0L187.0 -272.0L187.0 -699.0L65.0 -699.0L65.0 -0.0L187.0 -0.0L187.0 -129.0L260.0 -206.0L406.0 -0.0L548.0 -0.0L342.0 -286.0Z" />
        <path transform="translate(67.74 26.70) scale(0.03946)" fill={ink} d="M317.0 12.0C467.0 12.0 594.0 -112.0 594.0 -259.0C594.0 -406.0 467.0 -529.0 317.0 -529.0C167.0 -529.0 40.0 -406.0 40.0 -259.0C40.0 -112.0 167.0 12.0 317.0 12.0ZM317.0 -92.0C231.0 -92.0 159.0 -168.0 159.0 -259.0C159.0 -349.0 231.0 -425.0 317.0 -425.0C402.0 -425.0 474.0 -349.0 474.0 -259.0C474.0 -168.0 402.0 -92.0 317.0 -92.0Z" />
        <path transform="translate(91.82 26.70) scale(0.03946)" fill={ink} d="M541.0 -0.0L347.0 -265.0L532.0 -517.0L399.0 -517.0L281.0 -356.0L163.0 -517.0L29.0 -517.0L214.0 -264.0L20.0 -0.0L153.0 -0.0L280.0 -173.0L406.0 -0.0Z" />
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
