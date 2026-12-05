/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AURAS, buildAuraOutfit, scoreItem } from '../../aura';
import { SEED_CLOSET } from '../../seed';
import { auraFromText } from '../mood';

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test('typed moods blend the matching preset auras', () => {
  const a = auraFromText('first date in the rain');
  assert.match(a.blurb, /Rosé Soirée|Pluie à Montmartre/);
  assert.ok(a.vibes.includes('romantic') || a.vibes.includes('moody'));
  assert.ok(a.palette.length >= 4);
});

test('colour words in the mood join the palette', () => {
  assert.equal(auraFromText('red dinner tonight').palette[0], '#C8283C');
});

test('unknown moods still produce an aura', () => {
  const a = auraFromText('zxqv');
  assert.ok(a.palette.length > 0 && a.name === 'Zxqv');
});

test('pink gingham scores higher for a pink mood because of its accent', () => {
  const rose = AURAS.find((a) => a.id === 'rose')!;
  const base = { id: 'x', name: 'x', category: 'top' as const, shape: 'blouse' as const, pattern: 'gingham' as const, vibes: [] };
  assert.ok(scoreItem({ ...base, color: '#C8A27A', accent: '#F4A7B9' }, rose) > scoreItem({ ...base, color: '#C8A27A', accent: '#3E4A61' }, rose));
});

test('repeat penalty rotates the closet across re-rolls', () => {
  const aura = AURAS.find((a) => a.id === 'cafe')!;
  let recent: string[] = [];
  const looks = new Set<string>();
  for (let i = 0; i < 4; i++) {
    const o = buildAuraOutfit(SEED_CLOSET, aura, seeded(42), recent);
    looks.add(JSON.stringify(o));
    recent = [...(Object.values(o) as string[]), ...recent].slice(0, 15);
  }
  assert.ok(looks.size >= 3, `expected variety, got ${looks.size} distinct looks`);
});
