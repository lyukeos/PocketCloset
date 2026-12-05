import type { Aura } from '../aura';
import type { Garment } from '../types';
import { supabase } from './supabase';

/**
 * Optional Claude-powered helpers, served by Supabase Edge Functions (supabase/functions).
 * Off unless EXPO_PUBLIC_AI=1 and the user is signed in; every caller falls back to on-device logic.
 */
export const aiEnabled = process.env.EXPO_PUBLIC_AI === '1' && !!supabase;

async function call<T>(fn: string, body: Record<string, unknown>): Promise<T | null> {
  if (!aiEnabled || !supabase) return null;
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) return null;
  const { data, error } = await supabase.functions.invoke(fn, { body });
  if (error || !data || (data as any).error) {
    console.warn(`${fn} unavailable, using on-device result`, error ?? (data as any)?.error);
    return null;
  }
  return data as T;
}

export type GarmentTags = Pick<Garment, 'name' | 'category' | 'shape' | 'color' | 'pattern' | 'vibes'> & { accent: string | null };

export const tagGarment = (image: string, mediaType: string) => call<GarmentTags>('analyze-garment', { image, mediaType });

export const moodToAura = (mood: string) => call<Omit<Aura, 'id'>>('mood-to-aura', { mood });
