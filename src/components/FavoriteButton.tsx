'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toggleFavorite } from '@/app/actions';
import { Icon } from './Icon';

export default function FavoriteButton({ listingId, initial }: { listingId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [, start] = useTransition();
  const router = useRouter();
  return (
    <button aria-label={on ? 'Remove from favorites' : 'Save to favorites'} aria-pressed={on} className="w-11 h-11 flex items-center justify-center"
      onClick={() => start(async () => { const r = await toggleFavorite(listingId); if (r.needLogin) return router.push('/login'); setOn(!!r.on); })}>
      <Icon name="heart" size={26} sw={2} stroke="#fff" fill={on ? '#D9103F' : 'rgba(0,0,0,0.45)'} className="drop-shadow" />
    </button>
  );
}
