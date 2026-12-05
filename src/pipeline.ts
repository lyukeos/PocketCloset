import { Platform } from 'react-native';
import { analyzePixels, type Analysis } from './lib/analyze';

export interface PhotoAnalysis extends Omit<Analysis, 'mask' | 'coverage'> {
  cutoutUri?: string; // PNG with the background removed
  jpegBase64?: string; // small JPEG of the original photo, for the optional AI tagger
}

const SIZE = 160; // analysis resolution: fast on phones, plenty for colour + silhouette

/**
 * Photo → garment suggestions, fully on-device and free (see src/lib/analyze.ts).
 * Web uses a canvas; native returns null until the server-side path (Edge Function) is on.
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
  const scale = SIZE / Math.max(img.width, img.height);
  const W = Math.max(1, Math.round(img.width * scale));
  const H = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, W, H);

  // small copy for the AI tagger (keeps uploads ~50 KB)
  const big = document.createElement('canvas');
  const s2 = Math.min(1, 512 / Math.max(img.width, img.height));
  big.width = Math.round(img.width * s2);
  big.height = Math.round(img.height * s2);
  big.getContext('2d')!.drawImage(img, 0, 0, big.width, big.height);
  const jpegBase64 = big.toDataURL('image/jpeg', 0.8).split(',')[1];

  const pixels = ctx.getImageData(0, 0, W, H);
  const a = analyzePixels({ data: pixels.data, width: W, height: H });
  if (!a) return null;

  // cut-out: knock out the background, soften the edge by one pixel
  for (let i = 0; i < W * H; i++) {
    if (!a.mask[i]) { pixels.data[i * 4 + 3] = 0; continue; }
    const x = i % W, y = (i / W) | 0;
    const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1 || !a.mask[i - 1] || !a.mask[i + 1] || !a.mask[i - W] || !a.mask[i + W];
    if (edge) pixels.data[i * 4 + 3] = 140;
  }
  ctx.putImageData(pixels, 0, 0);
  const { mask: _m, coverage: _c, ...rest } = a;
  return { ...rest, cutoutUri: canvas.toDataURL('image/png'), jpegBase64 };
}
