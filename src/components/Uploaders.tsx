'use client';
import { useState } from 'react';
import { Icon } from './Icon';
import { SortablePhotos } from './SortablePhotos';
import { compressImage } from '@/lib/compress-image';

async function sendPhoto(file: File) {
  const small = await compressImage(file);
  const fd = new FormData(); fd.append('file', small, small.name);
  const r = await fetch('/api/upload', { method: 'POST', body: fd });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'Upload failed.');
  return j.url as string;
}

/** Public photos (products, logo, cover). Writes the URLs as JSON into a hidden input named `name`. */
export function PhotoUploader({ name, initial = [], max, label, hint, shape = 'wide' }: { name: string; initial?: string[]; max: number; label: string; hint?: string; shape?: 'wide' | 'square' }) {
  const [urls, setUrls] = useState<string[]>(initial);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  async function add(files: FileList | null) {
    if (!files) return; setErr(''); setBusy(true);
    let next = [...urls];
    for (const f of Array.from(files)) {
      if (next.length >= max) break;
      try { next = max === 1 ? [await sendPhoto(f)] : [...next, await sendPhoto(f)]; setUrls(next); } catch (e) { setErr((e as Error).message); break; }
    }
    setBusy(false);
  }
  const tile = shape === 'square' ? 'aspect-square' : 'aspect-[4/3]';
  const addTile = urls.length < max ? (
    <label className={`${tile} rounded-xl border-2 border-dashed border-line-strong flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center px-2 hover:bg-surface-muted`}>
      <Icon name="camera" size={24} className="text-mute" sw={1.6} /><span className="text-xs font-semibold">{busy ? 'Optimising…' : urls.length ? 'Add more' : 'Add photo'}</span>
      <input type="file" accept="image/*,.heic,.heif" multiple={max > 1} className="sr-only" disabled={busy} onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
    </label>) : null;
  return (
    <div>
      <div className="lbl">{label}</div>
      <input type="hidden" name={name} value={max === 1 ? (urls[0] ?? '') : JSON.stringify(urls)} />
      {max > 1 ? <SortablePhotos urls={urls} onChange={setUrls} tile={tile} cols="grid-cols-[repeat(auto-fill,minmax(120px,1fr))]">{addTile}</SortablePhotos> : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
          {urls.map((u, i) => (
            <div key={u} className={`relative ${tile} rounded-xl overflow-hidden border border-line`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
              <button type="button" onClick={() => setUrls(urls.filter((x) => x !== u))} aria-label="Remove photo" className="absolute right-1.5 top-1.5 w-8 h-8 rounded-full bg-surface/95 flex items-center justify-center"><Icon name="x" size={14} sw={2.4} /></button>
            </div>))}
          {addTile}
        </div>)}
      {hint && <div className="text-xs text-mute mt-2">{hint}</div>}
      {err && <div role="alert" className="text-sm text-danger mt-2">{err}</div>}
    </div>
  );
}

type Doc = { name: string; label: string };
/** Private proof-of-business files. Writes [{name,label}] JSON into a hidden input. */
export function DocUploader({ name, initial = [], slots }: { name: string; initial?: Doc[]; slots: { label: string; required?: boolean; hint?: string }[] }) {
  const [docs, setDocs] = useState<Doc[]>(initial);
  const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  async function add(label: string, file: File | undefined) {
    if (!file) return; setErr(''); setBusy(label);
    try {
      const fd = new FormData(); fd.append('file', file);
      const r = await fetch('/api/business-doc', { method: 'POST', body: fd }); const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Upload failed.');
      setDocs((d) => [...d.filter((x) => x.label !== label), { name: j.name, label }]);
    } catch (e) { setErr((e as Error).message); }
    setBusy('');
  }
  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name={name} value={JSON.stringify(docs)} />
      {slots.map((s) => { const d = docs.find((x) => x.label === s.label); return (
        <div key={s.label} className="border border-line rounded-xl p-4 flex flex-wrap items-center gap-4 justify-between">
          <div className="min-w-0"><div className="text-body font-semibold">{s.label}{s.required ? '' : <span className="text-mute font-normal"> (optional)</span>}</div>
            <div className="text-xs text-mute mt-0.5">{d ? <a href={`/api/business-doc/${d.name}`} target="_blank" rel="noreferrer" className="underline">Uploaded, view file</a> : s.hint ?? 'PDF or a clear photo'}</div></div>
          <label className={'btn ' + (d ? 'btn-soft' : 'btn-outline') + ' !min-h-[40px] cursor-pointer'}>
            <Icon name={d ? 'check' : 'upload'} size={16} sw={2} />{busy === s.label ? 'Uploading…' : d ? 'Replace' : 'Upload'}
            <input type="file" accept="application/pdf,image/*,.heic,.heif" className="sr-only" disabled={!!busy} onChange={(e) => { add(s.label, e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>); })}
      {err && <div role="alert" className="text-sm text-danger">{err}</div>}
    </div>
  );
}
