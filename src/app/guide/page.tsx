import { Shell } from '@/components/Chrome';
import { GuideView } from '@/components/GuideView';
import { GUIDE } from '@/content/guide';

export const metadata = { title: 'Guide · How IsokoX works', description: 'How to find, book, bid, order, sell, host and run a store on IsokoX.' };

export default function Guide() {
  return <Shell staffView><main><GuideView title="How IsokoX works" intro="Everything you can do on IsokoX, step by step: finding and booking, bidding, ordering food, selling, hosting and running a business store." sections={GUIDE} /></main></Shell>;
}
