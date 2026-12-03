import type { Metadata } from 'next';
import { Shell } from '@/components/Chrome';
import { HitRow, SpaceSearch } from '@/components/Browse';
import { ListBand } from '@/components/Landing';
import { loadCatalog } from '@/lib/catalog';
import { DESTINATIONS, STAY_BOOKING, protectMode } from '@/lib/config';
import { stayTypes } from '@/lib/doors';
import { searchAll } from '@/lib/search';

export const metadata: Metadata = { title: 'Stays · IsokoX', description: 'Hotels, guesthouses and homes by the night across Rwanda: Kigali, Musanze, Rubavu, Karongi, Akagera and Nyungwe.' };
export const dynamic = 'force-dynamic';

/**
 * Stays landing (Airbnb): the date search first, then one row per destination and one per type, each only when it has
 * stays, then "Host your place". No goods, deals or auctions here.
 */
export default async function Stays() {
  await loadCatalog();
  const wrap = 'max-w-[1440px] mx-auto px-4 md:px-10';
  const total = (await searchAll({ space: 'stays' })).total;
  return (
    <Shell space="stays" search={false}><main>
      <section aria-labelledby="stays-title" className="bg-surface-muted border-b border-line">
        <div className={wrap + ' py-8 md:py-12 flex flex-col gap-5'}>
          <div><h1 id="stays-title" className="page-title">Stay anywhere <span className="text-primary-deep">in Rwanda.</span></h1>
            <p className="text-body md:text-subhead text-ink-soft mt-1.5">Hotels, guesthouses and homes by the night. Pick your dates to see what is free.</p></div>
          <SpaceSearch sp={{}} space="stays" />
        </div>
      </section>
      <div className={wrap + ' pt-8 md:pt-10 flex flex-col gap-10'}>
        {total === 0 && <p className="border border-line rounded-2xl p-12 text-center text-mute">No stays yet. New places appear as soon as they are approved.</p>}
        {DESTINATIONS.map((d) => <HitRow key={d.key} id={`dest-${d.key}`} title={`Stays in ${d.label}`} sub={d.blurb} href={`/search?space=stays&dest=${d.key}`} sp={{ space: 'stays', dest: d.key }} />)}
        {stayTypes().map((t) => <HitRow key={t.slug} id={`type-${t.slug}`} title={t.label} sub={t.blurb} icon={t.icon} href={t.href} sp={{ space: 'stays', category: t.slug }} />)}
        <div className="pt-6"><ListBand id="host" title="Have a room or a home?" accent="Earn from it." body={protectMode() === 'live' ? `Guests book and pay on IsokoX. You accept within ${STAY_BOOKING.hostAcceptHours} hours and get paid ${STAY_BOOKING.payoutHoursAfterCheckin} hours after check-in. Listing is free.` : 'Guests find you by their dates and message you directly. Listing is free.'} cta="Host your place" href="/post?category=home&mode=rent&unit=night" second={{ label: 'Run a hotel or guesthouse? Open a store', href: '/businesses/new' }} /></div>
      </div>
    </main></Shell>
  );
}
