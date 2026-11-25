import Link from 'next/link';
import { getUser } from '@/lib/session';
import { getT } from '@/lib/i18n';
import { Icon } from './Icon';
import { logoutAction, setLang } from '@/app/login/actions';

export function Logo({ size = 26 }: { size?: number }) {
  return (
    <Link href="/" className="flex items-center gap-2 font-bold text-brand no-underline" style={{ fontSize: size, letterSpacing: -0.5 }}>
      <Icon name="home" size={size + 8} stroke="#D9103F" sw={2} /> isoko
    </Link>
  );
}

export async function Header({ active = '' }: { active?: string }) {
  const user = await getUser();
  const { t, l } = await getT();
  const nav = [['/search', t('listings'), 'Listings'], ['/businesses', t('businesses'), 'Businesses'], ['/agents', t('agents'), 'Agents'], ['/help', t('help'), 'Help']];
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 px-5 md:px-10 py-4 border-b border-[#EBEBEB] bg-white">
      <Logo />
      <nav className="flex flex-wrap gap-1">
        {nav.map(([h, label, key]) => (
          <Link key={h} href={h} className={'px-3.5 py-3 rounded-full text-[15px] no-underline ' + (active === key ? 'font-semibold' : 'font-medium')}>{label}</Link>
        ))}
      </nav>
      <div className="flex items-center gap-2">
        <Link href="/request" className="hidden sm:block text-sm font-medium px-3.5 py-3 no-underline">{t('request')}</Link>
        <Link href="/post" className="text-sm font-semibold px-3.5 py-3 no-underline">{t('post')}</Link>
        <form action={setLang}><input type="hidden" name="lang" value={l === 'en' ? 'rw' : 'en'} /><button className="text-sm font-semibold px-3 py-3 min-h-[44px]" aria-label="Switch language">{l === 'en' ? 'RW' : 'EN'}</button></form>
        {user ? (
          <div className="flex items-center gap-2">
            {user.role === 'STAFF' && <Link href="/admin" className="text-sm font-semibold px-3 py-3 no-underline">Admin</Link>}
            {user.agent?.status === 'APPROVED' && <Link href="/agent" className="text-sm font-semibold px-3 py-3 no-underline">Agent</Link>}
            <Link href="/account" className="flex items-center gap-2.5 border border-line rounded-full pl-3.5 pr-2 py-2 text-sm font-semibold no-underline">
              <Icon name="menu" size={16} sw={2} />
              <span className="w-[30px] h-[30px] rounded-full bg-[#717171] flex items-center justify-center"><Icon name="user" size={18} stroke="#fff" sw={2} /></span>
            </Link>
          </div>
        ) : (
          <Link href="/login" className="flex items-center gap-2.5 border border-line rounded-full px-3.5 py-2.5 text-sm font-semibold no-underline"><Icon name="menu" size={16} sw={2} /> {t('login')}</Link>
        )}
      </div>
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
        {col('Explore', [['/search?category=home', 'Homes'], ['/search?category=land', 'Land'], ['/search?category=vehicle', 'Vehicles'], ['/businesses', 'Businesses']])}
        {col('Sell or rent out', [['/post', 'Post an ad'], ['/account', 'Promote a listing'], ['/agents', 'Become an agent']])}
        {col('Support', [['/request', 'Request an item'], ['/help', 'Help centre'], ['/account', 'My account']])}
        <div><div className="font-semibold text-sm mb-3">Visit us</div><div className="text-sm text-[#484848] leading-relaxed">Kigali, Rwanda<br />Mon–Sat · 08:00–19:00</div></div>
      </div>
      <div className="max-w-[1280px] mx-auto mt-8 pt-6 border-t border-line flex flex-wrap justify-between gap-3 text-sm text-mute">
        <span>© {new Date().getFullYear()} Isoko · <Link href="/help#terms">Terms</Link> · <Link href="/help#privacy">Privacy</Link></span>
        <span>English · Kinyarwanda · RWF</span>
      </div>
    </footer>
  );
}

export function Shell({ children, active }: { children: React.ReactNode; active?: string }) {
  return (<><Header active={active} />{children}<Footer /></>);
}
