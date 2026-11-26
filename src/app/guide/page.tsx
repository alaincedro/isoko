import { Shell } from '@/components/Chrome';
import { GuideView } from '@/components/GuideView';
import { GUIDE } from '@/content/guide';

export const metadata = { title: 'Guide · How Isoko works', description: 'How to find, book, bid, order, sell, host and run a store on Isoko.' };

export default function Guide() {
  return <Shell staffView><GuideView title="How Isoko works" intro="Everything you can do on Isoko, step by step: finding and booking, bidding, ordering food, selling, hosting and running a business store." sections={GUIDE} /></Shell>;
}
