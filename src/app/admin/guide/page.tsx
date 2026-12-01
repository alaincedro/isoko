import Link from 'next/link';
import { GuideView } from '@/components/GuideView';
import { STAFF_GUIDE } from '@/content/guide';

export const metadata = { title: 'Staff guide · IsokoX' };

/** The staff manual: roles, each console section, and how the platform runs. The public guide is linked for reference. */
export default function StaffGuide() {
  return (<>
    <GuideView title="Staff guide" intro="How the admin console works, who can do what, and how to run IsokoX day to day." sections={STAFF_GUIDE} />
    <p className="max-w-[1180px] mx-auto px-4 md:px-10 -mt-8 pb-12 text-sm text-mute">What customers see is explained in the public <Link href="/guide" className="underline">guide</Link>.</p>
  </>);
}
