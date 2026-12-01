import { cookies } from 'next/headers';
const D = {
  en: { listings: 'Listings', businesses: 'Businesses', agents: 'Agents', help: 'Help', request: 'Request an item', liveAuctions: 'Live auctions', post: 'Sell or Rent on IsokoX', postStays: 'Host your place', postShop: 'Sell on IsokoX', login: 'Log in', account: 'My account', logout: 'Log out', heroTitle: 'Verified listings across Rwanda', heroSub: 'No commission · call or WhatsApp the owner directly', buy: 'Buy', rent: 'Rent', all: 'All', search: 'Search', verified: 'Verified' },
  rw: { listings: 'Ibyamamaza', businesses: 'Ubucuruzi', agents: 'Abahagarariye', help: 'Ubufasha', request: 'Saba ikintu', liveAuctions: 'Cyamunara', post: 'Gurisha cyangwa ukodeshe kuri IsokoX', postStays: 'Akira abashyitsi', postShop: 'Gurisha kuri IsokoX', login: 'Injira', account: 'Konti yanjye', logout: 'Sohoka', heroTitle: 'Ibyemejwe mu Rwanda hose', heroSub: 'Nta komisiyo · hamagara cyangwa wandikire nyirabyo kuri WhatsApp', buy: 'Gura', rent: 'Gukodesha', all: 'Byose', search: 'Shakisha', verified: 'Byemejwe' },
} as const;
export type Lang = keyof typeof D;
export async function getLang(): Promise<Lang> { const v = (await cookies()).get('lang')?.value; return v === 'rw' ? 'rw' : 'en'; }
export async function getT() { const l = await getLang(); return { l, t: (k: keyof (typeof D)['en']) => D[l][k] ?? D.en[k] }; }
