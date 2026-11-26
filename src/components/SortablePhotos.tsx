'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

/** Move one item to `to`; the items from `to` onwards shift one place along (the one you drop on becomes next). */
export const moveItem = <T,>(list: T[], from: number, to: number) => { const n = [...list]; const [x] = n.splice(from, 1); n.splice(to, 0, x); return n; };

type Drag = { from: number; to: number; x: number; y: number; dx: number; dy: number; w: number; h: number };

/**
 * Photo grid you reorder by dragging, like Airbnb's photo tour editor. Drop a photo on another one's place: it takes
 * that place and the rest move along, so the photo you dropped on becomes the next one. Works with a mouse (drag),
 * on phones (press and hold, then drag; a normal swipe still scrolls) and the keyboard (focus a photo, arrow keys).
 * The first photo is the cover.
 */
export function SortablePhotos({ urls, onChange, tile = 'aspect-[4/3]', cols = 'grid-cols-[repeat(auto-fill,minmax(130px,1fr))]', children }: {
  urls: string[]; onChange: (urls: string[]) => void; tile?: string; cols?: string; children?: React.ReactNode;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const [said, setSaid] = useState('');
  const grid = useRef<HTMLDivElement>(null);
  const pending = useRef<{ i: number; x: number; y: number; el: HTMLElement; timer?: ReturnType<typeof setTimeout>; touch: boolean } | null>(null);
  const dragRef = useRef<Drag | null>(null); dragRef.current = drag;

  // While dragging on a phone, stop the page from scrolling under the finger.
  useEffect(() => {
    const el = grid.current; if (!el) return;
    const block = (e: TouchEvent) => { if (dragRef.current) e.preventDefault(); };
    el.addEventListener('touchmove', block, { passive: false });
    return () => el.removeEventListener('touchmove', block);
  }, []);

  const targetAt = (x: number, y: number, fallback: number) => {
    const hit = document.elementsFromPoint(x, y).find((e) => (e as HTMLElement).dataset?.photoIdx !== undefined) as HTMLElement | undefined;
    return hit ? Number(hit.dataset.photoIdx) : fallback;
  };
  const begin = (i: number, x: number, y: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setDrag({ from: i, to: i, x, y, dx: x - r.left, dy: y - r.top, w: r.width, h: r.height });
    if (navigator.vibrate) try { navigator.vibrate(15); } catch { /* not supported */ }
  };
  function down(e: React.PointerEvent<HTMLDivElement>, i: number) {
    if ((e.target as HTMLElement).closest('button') || e.button !== 0 || urls.length < 2) return;
    const el = e.currentTarget, touch = e.pointerType !== 'mouse';
    el.setPointerCapture(e.pointerId);
    pending.current = { i, x: e.clientX, y: e.clientY, el, touch };
    if (touch) pending.current.timer = setTimeout(() => { const p = pending.current; if (p) begin(p.i, p.x, p.y, p.el); }, 280);
  }
  function move(e: React.PointerEvent) {
    const p = pending.current;
    if (drag) { setDrag({ ...drag, x: e.clientX, y: e.clientY, to: targetAt(e.clientX, e.clientY, drag.to) }); return; }
    if (!p) return;
    const far = Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8;
    if (p.touch && far) { clearTimeout(p.timer); pending.current = null; return; } // a swipe: let the page scroll
    if (!p.touch && far) begin(p.i, e.clientX, e.clientY, p.el);
  }
  function up() {
    if (pending.current?.timer) clearTimeout(pending.current.timer);
    pending.current = null;
    if (drag) { if (drag.to !== drag.from) { onChange(moveItem(urls, drag.from, drag.to)); setSaid(`Photo moved to position ${drag.to + 1}${drag.to === 0 ? ', now the cover' : ''}.`); } setDrag(null); }
  }
  function key(e: React.KeyboardEvent, i: number) {
    const to = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'Home' ? 0 : -9;
    if (to < 0 || to >= urls.length || to === i) return;
    e.preventDefault(); onChange(moveItem(urls, i, to)); setSaid(`Photo moved to position ${to + 1}${to === 0 ? ', now the cover' : ''}.`);
    requestAnimationFrame(() => (grid.current?.querySelector(`[data-photo-idx="${to}"]`) as HTMLElement | null)?.focus());
  }

  // Preview the new order while dragging: the dragged photo shows as a gap where it would land.
  const shown = drag ? moveItem(urls, drag.from, drag.to) : urls;
  return (
    <div>
      {urls.length > 1 && <p className="text-xs text-mute mb-2 flex items-center gap-1.5"><Icon name="grid" size={14} />Drag to reorder (on a phone, press and hold). The first photo is the cover.</p>}
      <div ref={grid} className={`grid ${cols} gap-3 select-none`} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {shown.map((u, i) => {
          const isDragged = !!drag && u === urls[drag.from];
          return (
            <div key={u} data-photo-idx={i} tabIndex={0} role="group" aria-roledescription="sortable photo" aria-label={`Photo ${i + 1} of ${urls.length}${i === 0 ? ', cover' : ''}. Use arrow keys to move.`}
              onPointerDown={(e) => down(e, i)} onKeyDown={(e) => key(e, i)} onContextMenu={(e) => e.preventDefault()}
              className={`relative ${tile} rounded-xl overflow-hidden border transition-transform duration-150 ${urls.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''} ${isDragged ? 'border-2 border-dashed border-ink bg-wash' : 'border-line'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" draggable={false} className={'w-full h-full object-cover pointer-events-none ' + (isDragged ? 'opacity-0' : '')} />
              {!isDragged && i === 0 && <span className="absolute left-1.5 top-1.5 chip bg-white/95 text-ink">Cover</span>}
              {!isDragged && i > 0 && <button type="button" onClick={() => { onChange(moveItem(urls, urls.indexOf(u), 0)); setSaid('Photo is now the cover.'); }} className="absolute left-1.5 bottom-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold min-h-[28px]">Make cover</button>}
              {!isDragged && <button type="button" onClick={() => onChange(urls.filter((x) => x !== u))} aria-label={`Remove photo ${i + 1}`} className="absolute right-1.5 top-1.5 w-9 h-9 rounded-full bg-white/95 flex items-center justify-center"><Icon name="x" size={15} sw={2.4} /></button>}
            </div>);
        })}
        {children}
      </div>
      {drag && (
        <div aria-hidden className="fixed z-50 pointer-events-none rounded-xl overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,.28)] ring-2 ring-white rotate-2" style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.w, height: drag.h }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urls[drag.from]} alt="" className="w-full h-full object-cover" />
        </div>)}
      <span role="status" className="sr-only">{said}</span>
    </div>
  );
}
