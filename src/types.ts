export type Category = 'top' | 'bottom' | 'dress' | 'shoes' | 'accessory';
export type Shape =
  | 'blouse' | 'cardigan' | 'sweater'   // top
  | 'skirt' | 'pants' | 'shorts'        // bottom
  | 'aline' | 'slip' | 'babydoll'       // dress
  | 'maryjane' | 'boot' | 'loafer'      // shoes
  | 'bow' | 'beret' | 'pearls';         // accessory
export type Pattern = 'solid' | 'stripes' | 'gingham' | 'polka' | 'lace';
export type Vibe = 'romantic' | 'cozy' | 'chic' | 'playful' | 'moody' | 'fresh';

export interface Garment {
  id: string;
  name: string;
  category: Category;
  shape: Shape;
  color: string;      // hex, extracted from the photo or picked
  accent?: string;    // second colour for stripes / gingham / dots (defaults to white)
  pattern: Pattern;
  vibes: Vibe[];
  photoUri?: string;  // background-removed cutout (web) or original photo, local only
  photoPath?: string; // path of the uploaded photo in Supabase Storage
}

export type Outfit = Partial<Record<Category, string>>; // category -> garment id

export const SHAPES: Record<Category, Shape[]> = {
  top: ['blouse', 'cardigan', 'sweater'],
  bottom: ['skirt', 'pants', 'shorts'],
  dress: ['aline', 'slip', 'babydoll'],
  shoes: ['maryjane', 'boot', 'loafer'],
  accessory: ['bow', 'beret', 'pearls'],
};

export type HairStyle = 'long' | 'bob' | 'pigtails';
export interface AvatarLook {
  hair: HairStyle;
  hairColor: string;
  skin: string;
}
