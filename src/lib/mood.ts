import { AURAS, type Aura } from '../aura';
import type { Vibe } from '../types';

/**
 * Offline mood parser: turns free text ("first date in the rain") into an aura by
 * blending the preset auras its words point at, plus any colours it names.
 */
const KEYWORDS: Record<string, string[]> = {
  rose: ['date', 'love', 'romantic', 'valentine', 'pink', 'flirty', 'kiss', 'roses', 'soiree', 'party', 'brunch', 'girly'],
  cafe: ['coffee', 'cafe', 'café', 'cozy', 'cosy', 'book', 'library', 'autumn', 'fall', 'study', 'class', 'lazy', 'sunday', 'latte'],
  pluie: ['rain', 'rainy', 'grey', 'gray', 'cloudy', 'sad', 'melancholy', 'blue', 'museum', 'winter', 'cold', 'stroll'],
  jardin: ['picnic', 'garden', 'park', 'spring', 'sunny', 'sun', 'summer', 'fresh', 'green', 'beach', 'market', 'flowers'],
  lilas: ['dream', 'dreamy', 'soft', 'lavender', 'purple', 'lilac', 'fairy', 'ballet', 'calm', 'cloud', 'clouds', 'gentle'],
  noir: ['night', 'dinner', 'bold', 'black', 'red', 'confident', 'boss', 'interview', 'concert', 'club', 'mysterious', 'main', 'chic'],
};
const COLOURS: Record<string, string> = {
  red: '#C8283C', pink: '#F4B6C2', blue: '#AFC4D8', navy: '#26324D', green: '#9DBF8E', yellow: '#F7E7A6', white: '#FFFFFF',
  black: '#2B2326', brown: '#8B5E4A', beige: '#F3E6D3', cream: '#F3E6D3', purple: '#B9A3E3', lilac: '#DCCDF2', grey: '#9A9AA0', gray: '#9A9AA0',
};

export function auraFromText(text: string): Aura {
  const words = text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  const hits = AURAS.map((a) => ({ a, n: words.filter((w) => KEYWORDS[a.id]?.includes(w)).length }))
    .filter((h) => h.n > 0)
    .sort((x, y) => y.n - x.n);
  const base = hits.length ? hits.map((h) => h.a) : [AURAS[Math.abs(hash(text)) % AURAS.length]];
  const named = words.map((w) => COLOURS[w]).filter(Boolean);

  const palette = [...new Set([...named, ...base.flatMap((a) => a.palette)])].slice(0, 6);
  const vibes = [...new Set(base.flatMap((a) => a.vibes))].slice(0, 3) as Vibe[];
  const lead = base[0];
  const title = text.trim().replace(/\s+/g, ' ');
  return {
    id: `mood:${title.toLowerCase()}`,
    name: title.length > 28 ? title.slice(0, 27) + '…' : title.charAt(0).toUpperCase() + title.slice(1),
    emoji: lead.emoji,
    blurb: base.length > 1 ? `a little ${base[0].name}, a little ${base[1].name}` : lead.blurb,
    palette,
    vibes,
    prefersDress: base.reduce((s, a) => s + a.prefersDress, 0) / base.length,
    bg: lead.bg,
  };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
