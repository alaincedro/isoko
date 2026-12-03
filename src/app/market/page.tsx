import type { Metadata } from 'next';
import { Shell } from '@/components/Chrome';
import { CategorySections, SearchPill } from '@/components/Browse';
import { ListBand, MarketTiles, QuickFinders, TrustStrip, VerifiedStores } from '@/components/Landing';
import { loadCatalog } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Market · IsokoX', description: 'Homes, land, vehicles and products to buy or rent across Rwanda, from people and verified businesses.' };
export const dynamic = 'force-dynamic';

/**
 * Market landing (Site structure v2): search; Amazon-style four-photo tiles (only those with content; category tiles
 * for new visitors); quick finders for property and vehicles; live auctions and one row per category; verified stores;
 * the trust strip; "Sell something". Deals sit in their tile, so there is no separate deals row.
 */
export default async function Market() {
  await loadCatalog();
  const wrap = 'max-w-[1440px] mx-auto px-4 md:px-10';
  return (
    <Shell space="market" search={false}><main>
      <section aria-labelledby="market-title" className="bg-surface-muted border-b border-line">
        <div className={wrap + ' py-8 md:py-12 flex flex-col gap-5'}>
          <div><h1 id="market-title" className="page-title">Buy and rent <span className="text-primary-deep">across Rwanda.</span></h1>
            <p className="text-body md:text-subhead text-ink-soft mt-1.5">Homes, land, vehicles and products from people and verified businesses.</p></div>
          <SearchPill sp={{ space: 'market' }} />
        </div>
      </section>
      <div className={wrap + ' pt-8 md:pt-10 flex flex-col gap-12'}>
        <MarketTiles />
        <QuickFinders />
        <CategorySections space="market" h="h2" />
        <VerifiedStores />
        <TrustStrip />
        <ListBand id="sell" title="Got something to sell?" accent="List it for free." body="Homes, land and vehicles get a free visit from our team. Phones, furniture and everything else go live after a quick call." cta="Sell something" href="/post" />
      </div>
    </main></Shell>
  );
}
