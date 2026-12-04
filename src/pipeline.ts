import { Platform } from 'react-native';
import { rgbToHex } from './color';

export interface PhotoAnalysis {
  color: string;          // dominant garment colour
  cutoutUri?: string;     // PNG with the background removed (web only in the prototype)
  busy: number;           // 0..1, how "printed" the garment looks (hint for pattern)
}

/**
 * Prototype photo -> garment step, fully on-device and free:
 *  1. downscale the photo
 *  2. estimate the background from the border pixels and mask it out
 *  3. bucket the remaining pixels and take the most common colour
 * Production swaps step 2 for a real segmentation model (see the plan doc).
 */
export async function analyzePhoto(uri: string): Promise<PhotoAnalysis | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new (globalThis as any).Image() as HTMLImageElement;
    i.crossOrigin = 'anonymous';
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = uri;
  });

  const W = 160;
  const H = Math.max(1, Math.round((img.height / img.width) * W));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H);
  const px = data.data;

  // 1) background = average of the outer border
  let br = 0, bg = 0, bb = 0, bn = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (x > 3 && x < W - 4 && y > 3 && y < H - 4) continue;
      const i = (y * W + x) * 4;
      br += px[i]; bg += px[i + 1]; bb += px[i + 2]; bn++;
    }
  }
  br /= bn; bg /= bn; bb /= bn;

  // 2) mask + 3) histogram of foreground colours (4 bits per channel)
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  let fg = 0;
  for (let i = 0; i < px.length; i += 4) {
    const d = Math.hypot(px[i] - br, px[i + 1] - bg, px[i + 2] - bb);
    if (d < 48) { px[i + 3] = 0; continue; }
    fg++;
    const key = ((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4);
    const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n++; e.r += px[i]; e.g += px[i + 1]; e.b += px[i + 2];
    buckets.set(key, e);
  }
  if (fg < 20) return { color: rgbToHex(br, bg, bb), busy: 0 };

  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n);
  const top = sorted[0];
  const color = rgbToHex(top.r / top.n, top.g / top.n, top.b / top.n);
  const topShare = sorted.slice(0, 3).reduce((s, e) => s + e.n, 0) / fg;

  ctx.putImageData(data, 0, 0);
  return { color, cutoutUri: canvas.toDataURL('image/png'), busy: 1 - topShare };
}
