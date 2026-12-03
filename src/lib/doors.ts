import { NIGHTLY_LISTING_CATS, PROVINCES, SPACES } from './config';
import { activeCats, activeSubs, spaceCats } from './catalog';

/**
 * Stay types (the Stays menu and the Stays page): every category in Stays (Hotels…), then the listing types let by the
 * night or day (Homes → "Homes by the night"). Call after `await loadCatalog()`.
 */
export function stayTypes() {
  return [
    ...spaceCats('stays').map((c) => ({ slug: c.slug, label: c.name, icon: c.icon, blurb: c.blurb, href: `/search?space=stays&category=${c.slug}` })),
    ...activeCats().filter((c) => NIGHTLY_LISTING_CATS.includes(c.slug)).map((c) => ({ slug: c.slug, label: `${c.name} by the night`, icon: c.icon, blurb: 'Flats and houses let by the night or day', href: `/search?space=stays&category=${c.slug}` })),
  ];
}
/** What the header's door menus need, serialisable for the client. */
export function doorMenus() {
  return {
    doors: SPACES.map(({ key, label, icon, href }) => ({ key, label, icon, href })),
    market: spaceCats('market').map((c) => ({ slug: c.slug, name: c.name, icon: c.icon, subs: activeSubs(c).map((s) => s.name) })),
    stays: { provinces: PROVINCES.map((p) => ({ name: p.name, districts: [...p.districts] })), types: stayTypes().map(({ label, icon, href }) => ({ label, icon, href })) },
  };
}
