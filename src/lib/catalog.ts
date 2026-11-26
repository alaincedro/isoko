import { randomInt } from 'crypto';
import { asc } from 'drizzle-orm';
import { db, schema } from './db';
import { DEFAULT_SPACE, NIGHTLY_LISTING_CATS, isBusinessTool, isSpace, type BusinessTool, type Space } from './config';

/**
 * The category tree, read from the database (Admin → Categories) so changes apply across the site at once.
 * Server components call `await loadCatalog()` before rendering; sync helpers (catLabel, catIcon…) then read the
 * same in-memory snapshot. Admin changes call invalidateCatalog(); other server instances refresh within TTL_MS.
 */
export type Mode = 'sale' | 'rent';
export type Sub = { id: string; name: string; active: boolean };
export type Cat = {
  id: string; slug: string; name: string; icon: string; blurb: string; position: number; active: boolean; builtIn: boolean;
  allowListings: boolean; modes: Mode[]; needsVisit: boolean; condition: boolean; prefix: string; space: Space; tools: BusinessTool[]; subs: Sub[];
};
type Def = Omit<Cat, 'id' | 'active' | 'subs' | 'position'> & { subs: string[] };

/** Starting tree (also what the seed and the first migration insert). */
export const DEFAULT_CATALOG: Def[] = [
  { slug: 'home', name: 'Homes', blurb: 'Houses and flats to rent or buy, visited by our team', icon: 'home', builtIn: true, allowListings: true, modes: ['sale', 'rent'], needsVisit: true, condition: false, prefix: 'H', space: 'rentbuy', tools: ['rentals', 'auctions'], subs: ['Houses for sale', 'Houses for rent', 'Apartments', 'Commercial space', 'Property management'] },
  { slug: 'land', name: 'Land', blurb: 'Residential and farm plots, many with title deeds ready', icon: 'land', builtIn: true, allowListings: true, modes: ['sale'], needsVisit: true, condition: false, prefix: 'L', space: 'rentbuy', tools: ['auctions'], subs: ['Plots'] },
  { slug: 'vehicle', name: 'Vehicles', blurb: 'From private sellers and verified dealers', icon: 'car', builtIn: true, allowListings: true, modes: ['sale', 'rent'], needsVisit: true, condition: true, prefix: 'V', space: 'rentbuy', tools: ['rentals', 'auctions', 'bulk'], subs: ['Cars', 'Motorcycles', 'Spare parts', 'Tyres & batteries', 'Car hire', 'Servicing & repairs'] },
  { slug: 'electronics', name: 'Electronics', blurb: 'New and used, from people and shops near you', icon: 'tech', builtIn: true, allowListings: true, modes: ['sale'], needsVisit: false, condition: true, prefix: 'E', space: 'shop', tools: ['auctions', 'bulk'], subs: ['Phones & tablets', 'Laptops & computers', 'TV & audio', 'Home appliances', 'Accessories', 'Repairs & services'] },
  { slug: 'furniture', name: 'Furniture', blurb: 'Ready-made and made to order', icon: 'sofa', builtIn: true, allowListings: true, modes: ['sale'], needsVisit: false, condition: true, prefix: 'F', space: 'shop', tools: ['auctions', 'bulk'], subs: ['Living room', 'Bedroom', 'Kitchen & dining', 'Office', 'Outdoor', 'Custom made'] },
  { slug: 'construction', name: 'Building', blurb: 'Building materials and services at trade prices', icon: 'building', builtIn: false, allowListings: false, modes: ['sale'], needsVisit: false, condition: true, prefix: 'C', space: 'shop', tools: ['bulk', 'rentals'], subs: ['Cement & blocks', 'Steel & iron sheets', 'Tiles & finishes', 'Plumbing & electrical', 'Tools & equipment hire', 'Building services'] },
  { slug: 'hotels', name: 'Hotels', blurb: 'Rooms, events and getaways', icon: 'building', builtIn: false, allowListings: false, modes: ['rent'], needsVisit: false, condition: false, prefix: 'T', space: 'stays', tools: ['stays'], subs: ['Rooms', 'Conference & events', 'Restaurant & bar', 'Packages & tours'] },
  { slug: 'restaurants', name: 'Food', blurb: 'Meals, catering and delivery', icon: 'shop', builtIn: false, allowListings: false, modes: ['sale'], needsVisit: false, condition: false, prefix: 'R', space: 'shop', tools: ['menu', 'bulk'], subs: ['Meals', 'Drinks', 'Catering', 'Delivery'] },
  { slug: 'other', name: 'More', blurb: 'Products and services across Rwanda', icon: 'grid', builtIn: false, allowListings: false, modes: ['sale'], needsVisit: false, condition: false, prefix: 'X', space: 'shop', tools: ['auctions', 'bulk'], subs: ['Products', 'Services'] },
];
const fromDefaults = (): Cat[] => DEFAULT_CATALOG.map((d, i) => ({ ...d, id: d.slug, active: true, position: i, subs: d.subs.map((n) => ({ id: d.slug + ':' + n, name: n, active: true })) }));

const TTL_MS = 15_000;
let snap: { at: number; cats: Cat[] } | null = null;

export async function loadCatalog(): Promise<Cat[]> {
  if (snap && Date.now() - snap.at < TTL_MS) return snap.cats;
  try {
    const rows = await db.select().from(schema.categories).orderBy(asc(schema.categories.position), asc(schema.categories.name));
    if (!rows.length) { snap = { at: Date.now(), cats: fromDefaults() }; return snap.cats; }
    const cats: Cat[] = rows.filter((r) => !r.parentId).map((r) => ({
      id: r.id, slug: r.slug, name: r.name, icon: r.icon, blurb: r.blurb, position: r.position, active: r.active, builtIn: r.builtIn,
      allowListings: r.allowListings, modes: r.modes.split(',').filter((m): m is Mode => m === 'sale' || m === 'rent'), needsVisit: r.needsVisit, condition: r.condition, prefix: r.prefix, space: isSpace(r.space) ? r.space : DEFAULT_SPACE, tools: r.tools.split(',').filter(isBusinessTool),
      subs: rows.filter((s) => s.parentId === r.id).map((s) => ({ id: s.id, name: s.name, active: s.active })),
    }));
    snap = { at: Date.now(), cats };
  } catch { if (!snap) snap = { at: 0, cats: fromDefaults() }; }
  return snap.cats;
}
export const invalidateCatalog = () => { snap = null; };

/** Snapshot (all, including hidden). Use after `await loadCatalog()`. */
export const allCats = (): Cat[] => snap?.cats ?? fromDefaults();
/** Visible top categories, in admin order. */
export const activeCats = () => allCats().filter((c) => c.active);
export const catBySlug = (slug?: string | null) => allCats().find((c) => c.slug === slug);
export const activeSubs = (c: Cat) => c.subs.filter((s) => s.active);
export const catLabel = (slug: string) => catBySlug(slug)?.name ?? slug;
export const catIcon = (slug: string) => catBySlug(slug)?.icon ?? 'grid';
/** Visible top categories in one tab (Stays / Rent & buy / Shop). */
export const spaceCats = (space: Space) => activeCats().filter((c) => c.space === space);
/** Categories a tab browses: its own, and for Stays also the listing types that can be let by the night (homes). */
export const tabCats = (space: Space) => activeCats().filter((c) => c.space === space || (space === 'stays' && NIGHTLY_LISTING_CATS.includes(c.slug)));
/** Which tab a category belongs to. */
export const spaceOf = (slug?: string | null): Space | undefined => catBySlug(slug)?.space;
/** Categories where private people can post an ad. */
export const listingCats = () => activeCats().filter((c) => c.allowListings && c.modes.length > 0);
export const newRef = (slug: string) => (catBySlug(slug)?.prefix ?? 'X') + '-' + randomInt(1000, 99999);

const TINTS: Record<string, string> = { home: '#F1ECE6', land: '#E9F0E6', vehicle: '#E4ECF3', electronics: '#ECEDEF', furniture: '#F2E9E4', construction: '#ECEBE6', hotels: '#E3F4EA', restaurants: '#FDE7E9' };
const PALETTE = ['#F1ECE6', '#E4EEFB', '#EDE7F6', '#E3F4EA', '#FBEFE3', '#ECEBE6', '#FDE7E9', '#EFEFEF'];
/** Placeholder background when an item has no photo. Admin-added categories get a stable colour from their slug. */
export const catTint = (slug: string) => TINTS[slug] ?? PALETTE[[...slug].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

/** Minimal, serialisable tree for client components (mega menu, posting form). */
export const clientCats = (space?: Space) => (space ? spaceCats(space) : activeCats()).map((c) => ({ slug: c.slug, space: c.space, name: c.name, icon: c.icon, blurb: c.blurb, modes: c.modes, needsVisit: c.needsVisit, allowListings: c.allowListings, auctions: c.tools.includes('auctions'), subs: activeSubs(c).map((s) => s.name) }));
/** Business tools of a category (a business uses its main category's). */
export const toolsOf = (slug?: string | null): BusinessTool[] => catBySlug(slug)?.tools ?? [];
export const hasTool = (slug: string | null | undefined, tool: BusinessTool) => toolsOf(slug).includes(tool);
export type ClientCat = ReturnType<typeof clientCats>[number];

/** Old business-sector names → category slugs (used once when moving to the database tree, and by old links). */
export const LEGACY_SECTOR: Record<string, string> = { Electronics: 'electronics', 'Car dealers': 'vehicle', 'Real estate': 'home', Hotels: 'hotels', Furniture: 'furniture', Construction: 'construction', Restaurants: 'restaurants', Other: 'other' };

/** Insert the default tree if the table is empty. */
export async function insertDefaultCatalog(d: typeof db = db) {
  const C = schema.categories;
  if ((await d.select({ id: C.id }).from(C).limit(1)).length) return;
  for (const [i, c] of DEFAULT_CATALOG.entries()) {
    const { subs, modes, tools, ...rest } = c;
    const [top] = await d.insert(C).values({ ...rest, modes: modes.join(','), tools: tools.join(','), position: i }).returning();
    for (const [j, name] of subs.entries()) await d.insert(C).values({ slug: `${c.slug}--${slugifyCat(name)}`, name, parentId: top.id, position: j, icon: c.icon });
  }
  invalidateCatalog();
}
export const slugifyCat = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'category';
