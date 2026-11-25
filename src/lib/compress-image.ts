'use client';
/**
 * Shrinks a phone photo in the browser before upload, so a 12 MB camera shot
 * becomes ~1 MB and uploads quickly on mobile data. The server re-encodes it
 * again (src/app/api/upload/route.ts), so this step is only about speed.
 * If the browser cannot decode the file (e.g. HEIC on Chrome), the original is
 * returned untouched and the server decides.
 */
const MAX_EDGE = 2560; // a bit above the stored size so the server resize stays crisp
const QUALITY = 0.9;
const SKIP_BELOW = 800 * 1024; // already small: send as is

export async function compressImage(file: File): Promise<File> {
  if (typeof createImageBitmap !== 'function') return file;
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return file; }
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
    const isWebSafe = /^image\/(jpeg|png|webp)$/.test(file.type);
    if (scale === 1 && file.size < SKIP_BELOW && isWebSafe) return file;
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); // transparent PNGs get a white background, not black
    ctx.drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', QUALITY));
    if (!blob || (blob.size >= file.size && isWebSafe)) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } finally { bmp.close(); }
}
