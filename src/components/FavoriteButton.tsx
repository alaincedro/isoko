'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toggleFavorite } from '@/app/actions';
import { Icon } from './Icon';

export default function FavoriteButton({ id, kind = 'listing', initial }: { id: string; kind?: 'listing' | 'product'; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [, start] = useTransition();
  const router = useRouter();
  return (
    <button aria-label={on ? 'Remove from favourites' : 'Save to favourites'} aria-pressed={on} className="w-11 h-11 flex items-center justify-center"
      onClick={() => start(async () => { const r = await toggleFavorite(id, kind); if (r.needLogin) return router.push('/login'); setOn(!!r.on); })}>
      <Icon name="heart" size={26} sw={2} stroke="#fff" fill={on ? '#13D0AA' : 'rgba(0,0,0,0.45)'} className="drop-shadow" />
    </button>
  );
}
