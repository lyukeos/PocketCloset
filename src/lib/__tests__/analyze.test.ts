/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyzePixels, type Rgba } from '../analyze';

/** Tiny rasteriser for synthetic "photos": off-white backdrop with a soft shadow and sensor noise. */
function photo(W: number, H: number, inside: (x: number, y: number) => boolean, paint: (x: number, y: number) => number[]): Rgba {
  const data = new Uint8ClampedArray(W * H * 4);
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 10;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const shade = 236 - (x / W) * 22; // uneven light across the backdrop
    const c = inside(x, y) ? paint(x, y) : [shade, shade - 3, shade - 8];
    data[i] = c[0] + noise(); data[i + 1] = c[1] + noise(); data[i + 2] = c[2] + noise(); data[i + 3] = 255;
  }
  return { data, width: W, height: H };
}

const W = 120, H = 140;
const tee = (x: number, y: number) =>
  (y > 20 && y < 125 && x > 35 && x < 85) || (y > 20 && y < 55 && x > 12 && x < 108); // body + short sleeves
const dress = (x: number, y: number) => {
  if (y < 15 || y > 132) return false;
  const half = y < 40 ? 22 + (y < 35 ? 14 : 0) : 16 + (y - 40) * 0.4;
  return Math.abs(x - 60) < half;
};
const trousers = (x: number, y: number) =>
  (y > 10 && y < 50 && x > 30 && x < 90) || (y >= 50 && y < 135 && ((x > 30 && x < 56) || (x > 64 && x < 90)));
const shoes = (x: number, y: number) =>
  ((x - 32) ** 2 / 400 + (y - 80) ** 2 / 150 < 1) || ((x - 88) ** 2 / 400 + (y - 80) ** 2 / 150 < 1);

const PINK = [244, 167, 185], NAVY = [40, 52, 85], WHITE = [250, 250, 250], SAGE = [150, 190, 140], DENIM = [90, 120, 165], BLACK = [30, 26, 28];

test('solid pink short-sleeve top', () => {
  const a = analyzePixels(photo(W, H, tee, () => PINK))!;
  assert.equal(a.category, 'top');
  assert.equal(a.shape, 'blouse');
  assert.equal(a.pattern, 'solid');
  assert.match(a.name, /blush|rose/i);
  assert.ok(a.vibes.includes('romantic'));
});

test('navy/white marinière is striped', () => {
  const a = analyzePixels(photo(W, H, tee, (_x, y) => (Math.floor(y / 5) % 2 ? NAVY : WHITE)))!;
  assert.equal(a.pattern, 'stripes');
  assert.ok(a.accent, 'has an accent colour');
});

test('sage gingham dress', () => {
  const a = analyzePixels(photo(W, H, dress, (x, y) => {
    const cx = Math.floor(x / 6) % 2, cy = Math.floor(y / 6) % 2;
    return cx && cy ? [110, 160, 100] : cx || cy ? SAGE : WHITE;
  }))!;
  assert.equal(a.category, 'dress');
  assert.equal(a.pattern, 'gingham');
});

test('polka-dot skirt colour reads as the base', () => {
  const skirt = (x: number, y: number) => y > 30 && y < 100 && Math.abs(x - 60) < 25 + (y - 30) * 0.45;
  const a = analyzePixels(photo(W, H, skirt, (x, y) => ((x % 12 - 6) ** 2 + (y % 12 - 6) ** 2 < 7 ? WHITE : PINK)))!;
  assert.equal(a.pattern, 'polka');
  assert.equal(a.category, 'bottom');
  assert.equal(a.shape, 'skirt');
});

test('denim trousers have a leg gap', () => {
  const a = analyzePixels(photo(W, H, trousers, () => DENIM))!;
  assert.equal(a.category, 'bottom');
  assert.equal(a.shape, 'pants');
});

test('pair of black shoes', () => {
  const a = analyzePixels(photo(W, H, shoes, () => BLACK))!;
  assert.equal(a.category, 'shoes');
  assert.ok(a.vibes.includes('chic'));
});

test('empty backdrop returns null', () => {
  assert.equal(analyzePixels(photo(W, H, () => false, () => WHITE)), null);
});

test('white stripes on a white backdrop stay one garment', () => {
  const a = analyzePixels(photo(W, H, tee, (_x, y) => (Math.floor(y / 5) % 2 ? NAVY : [238, 236, 232])))!;
  assert.equal(a.category, 'top');
  assert.equal(a.pattern, 'stripes');
});
