/**
 * On-device garment analysis (pipeline v2). Pure functions over an RGBA buffer,
 * so the same code runs in the browser (canvas) and in unit tests.
 *
 *   photo ─► background flood-fill ─► largest blob ─► k-means colours
 *         ─► pattern (stripes / gingham / polka / solid) ─► silhouette guess ─► vibes + name
 */
import { hexToHsl, rgbToHex } from '../color';
import type { Category, Pattern, Shape, Vibe } from '../types';

export interface Rgba { data: Uint8ClampedArray | Uint8Array; width: number; height: number }

export interface Analysis {
  color: string;
  accent?: string;
  pattern: Pattern;
  category: Category;
  shape: Shape;
  vibes: Vibe[];
  name: string;
  mask: Uint8Array;   // 1 = garment
  coverage: number;   // share of the frame that is garment
}

type RGB = [number, number, number];
const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ── 1. background removal ────────────────────────────────────────────────
/** Flood-fills the background inward from the border. Gentle gradients (shadows, uneven light) are followed. */
export function backgroundMask({ data, width: W, height: H }: Rgba): Uint8Array {
  const px = (i: number): RGB => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  const border: RGB[] = [];
  for (let x = 0; x < W; x++) border.push(px(x), px((H - 1) * W + x));
  for (let y = 0; y < H; y++) border.push(px(y * W), px(y * W + W - 1));
  // median border colour is robust to a garment touching the edge
  const med = [0, 1, 2].map((c) => border.map((b) => b[c]).sort((a, b) => a - b)[border.length >> 1]) as RGB;

  const bg = new Uint8Array(W * H);
  const stack: number[] = [];
  const seed = (i: number) => { if (!bg[i] && dist(px(i), med) < 60) { bg[i] = 1; stack.push(i); } };
  for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }

  while (stack.length) {
    const i = stack.pop()!;
    const x = i % W, y = (i / W) | 0, c = px(i);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (bg[j]) continue;
      const n = px(j);
      if (dist(n, med) < 38 || (dist(n, c) < 10 && dist(n, med) < 90)) { bg[j] = 1; stack.push(j); }
    }
  }
  return bg;
}

/** Connected components (4-neighbour) of a binary mask, largest first. */
export function components(mask: Uint8Array, W: number, H: number): number[][] {
  const seen = new Uint8Array(W * H);
  const out: number[][] = [];
  for (let s = 0; s < W * H; s++) {
    if (!mask[s] || seen[s]) continue;
    const comp: number[] = [], stack = [s];
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      comp.push(i);
      const x = i % W, y = (i / W) | 0;
      if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (y > 0) push(i - W); if (y < H - 1) push(i + W);
    }
    out.push(comp);
    function push(j: number) { if (mask[j] && !seen[j]) { seen[j] = 1; stack.push(j); } }
  }
  return out.sort((a, b) => b.length - a.length);
}

/** Square max/min filter, separable. */
function morph(mask: Uint8Array, W: number, H: number, r: number, dilate: boolean): Uint8Array {
  const pass = (src: Uint8Array, horizontal: boolean) => {
    const out = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v = dilate ? 0 : 1;
      for (let k = -r; k <= r; k++) {
        const xx = horizontal ? x + k : x, yy = horizontal ? y : y + k;
        const m = xx < 0 || yy < 0 || xx >= W || yy >= H ? 0 : src[yy * W + xx];
        if (dilate ? m : !m) { v = dilate ? 1 : 0; break; }
      }
      out[y * W + x] = v;
    }
    return out;
  };
  return pass(pass(mask, true), false);
}

/**
 * Closing (dilate then erode) bridges thin gaps, e.g. white stripes on a white backdrop
 * that the flood-fill wrongly took for background.
 */
export const close = (mask: Uint8Array, W: number, H: number, r = 3) => morph(morph(mask, W, H, r, true), W, H, r, false);

function erode(mask: Uint8Array, W: number, H: number): Uint8Array {
  const out = new Uint8Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    out[i] = mask[i] & mask[i - 1] & mask[i + 1] & mask[i - W] & mask[i + W];
  }
  return out;
}

// ── 2. colours ───────────────────────────────────────────────────────────
/** Deterministic k-means (farthest-point init). Returns clusters sorted by size and each pixel's label. */
export function kmeans(points: RGB[], k: number, iters = 8) {
  const centers: RGB[] = [points[0]];
  while (centers.length < k) {
    let best = points[0], bestD = -1;
    for (let i = 0; i < points.length; i += 7) {
      const d = Math.min(...centers.map((c) => dist(points[i], c)));
      if (d > bestD) { bestD = d; best = points[i]; }
    }
    centers.push(best);
  }
  // start from the average so the first centre isn't an outlier
  centers[0] = [0, 1, 2].map((c) => points.reduce((s, p) => s + p[c], 0) / points.length) as RGB;
  const labels = new Uint8Array(points.length);
  for (let it = 0; it < iters; it++) {
    const sum = centers.map(() => [0, 0, 0, 0]);
    points.forEach((p, i) => {
      let bi = 0, bd = Infinity;
      centers.forEach((c, ci) => { const d = dist(p, c); if (d < bd) { bd = d; bi = ci; } });
      labels[i] = bi;
      const sm = sum[bi]; sm[0] += p[0]; sm[1] += p[1]; sm[2] += p[2]; sm[3]++;
    });
    sum.forEach((s, ci) => { if (s[3]) centers[ci] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  const sizes = centers.map((_, ci) => labels.reduce((n, l) => n + (l === ci ? 1 : 0), 0));
  const order = centers.map((_, i) => i).sort((a, b) => sizes[b] - sizes[a]);
  return { centers: order.map((i) => centers[i]), shares: order.map((i) => sizes[i] / points.length), labels: labels.map((l) => order.indexOf(l)) };
}

// ── 3. pattern ───────────────────────────────────────────────────────────
/**
 * minority = pixels not in the main colour cluster, inside the eroded mask.
 * stripes: colour changes mostly in one direction; polka: many small separate blobs;
 * gingham: changes in both directions with the minority forming a connected grid.
 */
export function detectPattern(minority: Uint8Array, inside: Uint8Array, W: number, H: number): Pattern {
  let n = 0, m = 0, hT = 0, vT = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!inside[i]) continue;
    n++; m += minority[i];
    if (x < W - 1 && inside[i + 1] && minority[i] !== minority[i + 1]) hT++;
    if (y < H - 1 && inside[i + W] && minority[i] !== minority[i + W]) vT++;
  }
  const share = m / Math.max(1, n);
  const density = (hT + vT) / Math.max(1, n);
  if (share < 0.08 || density < 0.03) return 'solid';
  const ratio = (Math.max(hT, vT) + 1) / (Math.min(hT, vT) + 1);
  if (ratio > 2.2) return 'stripes';
  const blobs = components(minority.map((v, i) => v & inside[i]) as Uint8Array, W, H).filter((c) => c.length >= 3);
  const biggest = blobs[0]?.length ?? 0;
  if (share < 0.35 && blobs.length >= 6 && biggest < m * 0.25) return 'polka';
  return 'gingham';
}

// ── 4. silhouette ────────────────────────────────────────────────────────
export function detectShape(mask: Uint8Array, W: number, H: number, comps: number[][]): { category: Category; shape: Shape } {
  const big = comps.filter((c) => c.length > comps[0].length * 0.4);
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (const c of big) for (const i of c) {
    const x = i % W, y = (i / W) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, aspect = bh / bw;
  if (big.length >= 2 && aspect < 1.1) return { category: 'shoes', shape: aspect > 0.75 ? 'boot' : 'maryjane' };

  const row = (f: number) => {
    const y = Math.min(y1, Math.max(y0, Math.round(y0 + f * (bh - 1))));
    let w = 0, runs = 0, prev = 0, gap = 0, maxGap = 0, started = false;
    for (let x = x0; x <= x1; x++) {
      const v = mask[y * W + x];
      if (v) { w++; if (!prev) runs++; if (started) maxGap = Math.max(maxGap, gap); gap = 0; started = true; } else if (started) gap++;
      prev = v;
    }
    return { w: w / bw, runs, gap: maxGap / bw };
  };
  const r = [0.08, 0.25, 0.45, 0.6, 0.75, 0.9].map(row);
  const legGap = r[4].runs >= 2 && r[5].runs >= 2 && r[5].gap > 0.06;
  if (legGap) return { category: 'bottom', shape: aspect > 1.25 ? 'pants' : 'shorts' };

  const sleeves = Math.max(r[0].w, r[1].w) > r[4].w * 1.25; // shoulders + sleeves wider than the body below
  const flare = r[5].w > r[2].w * 1.15;        // widens toward the hem
  const hemFlare = r[5].w > Math.min(r[1].w, r[2].w) * 1.5;
  if (aspect > 1.05 && flare && (hemFlare || aspect > 1.3) && r[5].w > 0.6) {
    return { category: 'dress', shape: sleeves ? 'aline' : r[0].w < 0.45 ? 'slip' : 'babydoll' };
  }
  if (aspect < 1.0 && flare && !sleeves) return { category: 'bottom', shape: 'skirt' };
  if (sleeves) {
    const longSleeves = r[3].w > r[4].w * 1.25 || r[3].runs >= 3;
    return { category: 'top', shape: longSleeves ? (aspect > 1.05 ? 'cardigan' : 'sweater') : 'blouse' };
  }
  return { category: 'top', shape: 'blouse' };
}

// ── 5. vibes + name ──────────────────────────────────────────────────────
const NAMED: [string, string][] = [
  ['white', '#FFFFFF'], ['ivory', '#F6F0E3'], ['cream', '#F3E6D3'], ['blush', '#F4B6C2'], ['rose', '#E8A3B4'],
  ['cherry', '#C8283C'], ['wine', '#7A1F2E'], ['caramel', '#C8A27A'], ['chocolate', '#5C3A2A'], ['butter', '#F7E7A6'],
  ['sage', '#9DBF8E'], ['forest', '#2F5B3A'], ['sky', '#AFC4D8'], ['denim', '#5D7BA6'], ['navy', '#26324D'],
  ['lilac', '#C9B4EA'], ['grey', '#9A9AA0'], ['black', '#1E1A1C'],
];
export function colourName(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16)) as RGB;
  return NAMED.map(([n, h]) => [n, dist([r, g, b], [1, 3, 5].map((o) => parseInt(h.slice(o, o + 2), 16)) as RGB)] as const)
    .sort((a, b) => a[1] - b[1])[0][0];
}

export function guessVibes(hex: string, pattern: Pattern): Vibe[] {
  const { h, s, l } = hexToHsl(hex);
  const v = new Set<Vibe>();
  if (l < 0.2) { v.add('chic'); v.add('moody'); }
  else if (s < 0.18) { v.add(l > 0.8 ? 'fresh' : 'chic'); v.add('cozy'); }
  else if (h < 20 || h >= 330) { v.add(l > 0.6 ? 'romantic' : 'chic'); if (l > 0.6) v.add('playful'); }
  else if (h < 50) v.add('cozy');
  else if (h < 75) { v.add('playful'); v.add('fresh'); }
  else if (h < 170) v.add('fresh');
  else if (h < 250) { v.add(l > 0.6 ? 'fresh' : 'moody'); if (s < 0.45) v.add('cozy'); }
  else { v.add('romantic'); v.add('fresh'); }
  if (pattern === 'gingham' || pattern === 'polka') v.add('playful');
  if (pattern === 'stripes') v.add('chic');
  return [...v].slice(0, 3);
}

const SHAPE_NAME: Record<Shape, string> = {
  blouse: 'blouse', cardigan: 'cardigan', sweater: 'sweater', skirt: 'skirt', pants: 'trousers', shorts: 'shorts',
  aline: 'dress', slip: 'slip dress', babydoll: 'babydoll', maryjane: 'Mary Janes', boot: 'boots', loafer: 'loafers',
  bow: 'bow', beret: 'beret', pearls: 'pearls',
};
const PATTERN_NAME: Partial<Record<Pattern, string>> = { stripes: 'striped', gingham: 'gingham', polka: 'polka-dot' };

// ── all together ─────────────────────────────────────────────────────────
export function analyzePixels(img: Rgba): Analysis | null {
  const { data, width: W, height: H } = img;
  const bg = backgroundMask(img);
  const fgRaw = close(bg.map((v) => (v ? 0 : 1)) as Uint8Array, W, H, Math.max(2, Math.round(Math.max(W, H) / 50)));
  const comps = components(fgRaw, W, H).filter((c) => c.length > W * H * 0.004);
  if (!comps.length) return null;
  const mask = new Uint8Array(W * H);
  for (const c of comps.filter((c) => c.length > comps[0].length * 0.4)) for (const i of c) mask[i] = 1;
  const coverage = mask.reduce((s, v) => s + v, 0) / (W * H);
  if (coverage < 0.02) return null;

  let inside = erode(mask, W, H);
  if (inside.reduce((s, v) => s + v, 0) < 30) inside = mask;
  const idx: number[] = [];
  inside.forEach((v, i) => v && idx.push(i));
  const pts = idx.map((i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]] as RGB);
  const { centers, shares, labels } = kmeans(pts, 3);

  const main = centers[0];
  const minority = new Uint8Array(W * H);
  let far = 0;
  idx.forEach((i, k) => { if (labels[k] !== 0 && dist(pts[k], main) > 40) { minority[i] = 1; far++; } });
  // the accent is the biggest clearly-different cluster; small clusters together can still make a print
  const accentIdx = [1, 2].filter((ci) => dist(centers[ci], main) > 55).sort((a, b) => shares[b] - shares[a])[0];
  let pattern: Pattern = accentIdx == null || far / idx.length < 0.08 ? 'solid' : detectPattern(minority, inside, W, H);
  // three distinct tones in a check = gingham (white, mid and the darker overlap)
  const threeTone = shares[1] > 0.12 && shares[2] > 0.12 && dist(centers[1], centers[2]) > 45;
  if (pattern === 'polka' && threeTone) pattern = 'gingham';

  const color = rgbToHex(...main);
  const accent = accentIdx != null && pattern !== 'solid' ? rgbToHex(...centers[accentIdx]) : undefined;
  const { category, shape } = detectShape(mask, W, H, comps);
  const name = [PATTERN_NAME[pattern], colourName(color), SHAPE_NAME[shape]].filter(Boolean).join(' ');
  return {
    color, accent, pattern, category, shape, mask, coverage,
    vibes: guessVibes(color, pattern),
    name: name.charAt(0).toUpperCase() + name.slice(1),
  };
}
