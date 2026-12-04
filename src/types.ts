export type Category = 'top' | 'bottom' | 'dress' | 'shoes' | 'accessory';
export type Shape =
  | 'blouse' | 'cardigan'          // top
  | 'skirt' | 'pants'              // bottom
  | 'aline' | 'slip'               // dress
  | 'maryjane' | 'boot'            // shoes
  | 'bow' | 'beret';               // accessory
export type Pattern = 'solid' | 'stripes' | 'gingham' | 'polka' | 'lace';
export type Vibe = 'romantic' | 'cozy' | 'chic' | 'playful' | 'moody' | 'fresh';

export interface Garment {
  id: string;
  name: string;
  category: Category;
  shape: Shape;
  color: string;      // hex, extracted from the photo or picked
  pattern: Pattern;
  vibes: Vibe[];
  photoUri?: string;  // background-removed cutout (web) or original photo
}

export type Outfit = Partial<Record<Category, string>>; // category -> garment id

export const SHAPES: Record<Category, Shape[]> = {
  top: ['blouse', 'cardigan'],
  bottom: ['skirt', 'pants'],
  dress: ['aline', 'slip'],
  shoes: ['maryjane', 'boot'],
  accessory: ['bow', 'beret'],
};
