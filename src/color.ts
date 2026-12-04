export type HSL = { h: number; s: number; l: number };

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

export function hexToHsl(hex: string): HSL {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

export function hslToHex({ h, s, l }: HSL): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
}

export function shade(hex: string, dl: number): string {
  const c = hexToHsl(hex);
  return hslToHex({ ...c, l: Math.max(0, Math.min(1, c.l + dl)) });
}

/** 0..1 similarity that treats low-saturation colours (neutrals) gently. */
export function colorSimilarity(a: string, b: string): number {
  const A = hexToHsl(a), B = hexToHsl(b);
  const hueGap = Math.min(Math.abs(A.h - B.h), 360 - Math.abs(A.h - B.h)) / 180;
  const chroma = Math.min(A.s, B.s);              // hue only matters if both are colourful
  const dist = hueGap * chroma * 1.4 + Math.abs(A.s - B.s) * 0.5 + Math.abs(A.l - B.l) * 0.9;
  return Math.max(0, 1 - dist);
}

export function isNeutral(hex: string): boolean {
  const c = hexToHsl(hex);
  return c.s < 0.18 || c.l > 0.9 || c.l < 0.15;
}
