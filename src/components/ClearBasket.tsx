'use client';
import { useEffect } from 'react';
/** Empties a restaurant's saved basket once its order is placed. Renders nothing. */
export function ClearBasket({ store }: { store: string }) {
  useEffect(() => { try { sessionStorage.removeItem(`isokox_basket_${store}`); } catch { /* storage blocked */ } }, [store]);
  return null;
}
