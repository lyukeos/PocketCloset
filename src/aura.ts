import { colorSimilarity, isNeutral } from './color';
import type { Category, Garment, Outfit, Vibe } from './types';

export interface Aura {
  id: string;
  name: string;
  emoji: string;
  blurb: string;
  palette: string[];
  vibes: Vibe[];
  prefersDress: number; // 0..1 chance weight for a dress vs top + bottom
  bg: string;
}

export const AURAS: Aura[] = [
  { id: 'rose', name: 'Rosé Soirée', emoji: '🌹', blurb: 'blush, bows and a little bit of drama',
    palette: ['#F4B6C2', '#E8A3B4', '#FFFFFF', '#C96F88'], vibes: ['romantic', 'playful'], prefersDress: 0.7, bg: '#FBE3E8' },
  { id: 'cafe', name: 'Café de Flore', emoji: '☕', blurb: 'cream, caramel, a book you will not finish',
    palette: ['#F3E6D3', '#C8A27A', '#8B5E4A', '#FFFFFF'], vibes: ['cozy', 'chic'], prefersDress: 0.2, bg: '#F6EDE1' },
  { id: 'pluie', name: 'Pluie à Montmartre', emoji: '☔', blurb: 'soft greys and blues for a rainy stroll',
    palette: ['#AFC4D8', '#6B7FA0', '#D9DDE3', '#3E4A61'], vibes: ['moody', 'cozy'], prefersDress: 0.2, bg: '#E6EDF4' },
  { id: 'jardin', name: 'Jardin du Luxembourg', emoji: '🌿', blurb: 'picnic gingham and fresh greens',
    palette: ['#CFE3C6', '#9DBF8E', '#FFFFFF', '#F7E7A6'], vibes: ['fresh', 'playful'], prefersDress: 0.6, bg: '#EAF3E5' },
  { id: 'lilas', name: 'Lilas Rêveur', emoji: '💜', blurb: 'dreamy lavender, head in the clouds',
    palette: ['#DCCDF2', '#B9A3E3', '#FFFFFF', '#F4D6E8'], vibes: ['romantic', 'fresh'], prefersDress: 0.5, bg: '#EFE8FA' },
  { id: 'noir', name: 'Minuit Chic', emoji: '🖤', blurb: 'black, red lip energy, main character',
    palette: ['#2B2326', '#7A1F2E', '#FFFFFF', '#5B3B47'], vibes: ['chic', 'moody'], prefersDress: 0.5, bg: '#EADDE1' },
];

/** How well a single garment fits an aura: colour fit (60%) + vibe overlap (40%). */
export function scoreItem(g: Garment, aura: Aura): number {
  const fit = (c: string) => Math.max(...aura.palette.map((p) => colorSimilarity(c, p)));
  // a print's second colour counts a little: pink gingham suits a pink mood even on white
  const colorFit = g.accent ? Math.max(fit(g.color), fit(g.color) * 0.7 + fit(g.accent) * 0.3) : fit(g.color);
  const neutralBonus = isNeutral(g.color) ? 0.08 : 0; // neutrals go with any mood
  const vibeFit = g.vibes.filter((v) => aura.vibes.includes(v)).length / Math.max(1, aura.vibes.length);
  return Math.min(1, colorFit * 0.6 + vibeFit * 0.4 + neutralBonus);
}

/** Weighted pick among the best few so repeated taps give fresh looks. */
function pick<T>(items: { item: T; score: number }[], rand: () => number): T | undefined {
  const best = items.sort((a, b) => b.score - a.score).slice(0, 3);
  if (!best.length) return undefined;
  const weights = best.map((b) => b.score ** 3);
  let r = rand() * weights.reduce((s, w) => s + w, 0);
  for (let i = 0; i < best.length; i++) if ((r -= weights[i]) <= 0) return best[i].item;
  return best[0].item;
}

/**
 * recent: garment ids from the last few aura looks; each repeat costs a little score,
 * so tapping again (or asking for a similar mood) rotates through the closet.
 */
export function buildAuraOutfit(closet: Garment[], aura: Aura, rand = Math.random, recent: string[] = []): Outfit {
  const repeatPenalty = (id: string) => recent.filter((r) => r === id).length * 0.12;
  const scored = (c: Category) =>
    closet.filter((g) => g.category === c).map((g) => ({ item: g, score: scoreItem(g, aura) - repeatPenalty(g.id) }));

  const outfit: Outfit = {};
  const dresses = scored('dress');
  const useDress = dresses.length > 0 && (rand() < aura.prefersDress || !scored('top').length);

  if (useDress) {
    outfit.dress = pick(dresses, rand)?.id;
  } else {
    const top = pick(scored('top'), rand);
    if (top) outfit.top = top.id;
    // bottoms get a harmony bonus for matching or neutral-balancing the top
    const bottoms = scored('bottom').map((b) => ({
      ...b,
      score: b.score + (top ? (isNeutral(b.item.color) || isNeutral(top.color) ? 0.15 : colorSimilarity(top.color, b.item.color) * 0.1) : 0),
    }));
    outfit.bottom = pick(bottoms, rand)?.id;
  }
  outfit.shoes = pick(scored('shoes'), rand)?.id;
  const acc = scored('accessory').filter((a) => a.score > 0.4);
  outfit.accessory = pick(acc, rand)?.id;
  return outfit;
}
