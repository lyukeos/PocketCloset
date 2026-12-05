import { useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AURAS, buildAuraOutfit, type Aura } from './aura';
import { SEED_CLOSET } from './seed';
import type { AvatarLook, Garment, Outfit } from './types';

interface ClosetState {
  userItems: Garment[];
  outfit: Outfit;
  look: AvatarLook;
  auraId?: string;
  customAura?: Aura;          // set when the aura came from a typed mood
  recentAuraItems: string[];  // ids worn in the last few aura looks (repeat penalty)
  addItem: (g: Garment) => void;
  removeItem: (id: string) => void;
  toggle: (g: Garment) => void;
  wearAura: (aura: string | Aura) => void;
  setLook: (patch: Partial<AvatarLook>) => void;
}

export const useCloset = create<ClosetState>()(
  persist(
    (set, get) => ({
      userItems: [],
      outfit: { top: 's1', bottom: 's6', shoes: 's12', accessory: 's14' },
      look: { hair: 'long', hairColor: '#8B5E4A', skin: '#FDE3D3' },
      recentAuraItems: [],
      addItem: (g) => {
        set((s) => ({ userItems: [g, ...s.userItems] }));
        get().toggle(g);
      },
      removeItem: (id) =>
        set((s) => ({
          userItems: s.userItems.filter((u) => u.id !== id),
          outfit: Object.fromEntries(Object.entries(s.outfit).filter(([, v]) => v !== id)),
        })),
      toggle: (g) =>
        set((s) => {
          const next: Outfit = { ...s.outfit };
          if (next[g.category] === g.id) delete next[g.category];
          else {
            next[g.category] = g.id;
            if (g.category === 'dress') { delete next.top; delete next.bottom; }
            if (g.category === 'top' || g.category === 'bottom') delete next.dress;
          }
          return { outfit: next, auraId: undefined, customAura: undefined };
        }),
      wearAura: (a) => {
        const aura = typeof a === 'string' ? AURAS.find((x) => x.id === a) ?? get().customAura : a;
        if (!aura) return;
        const outfit = buildAuraOutfit(allItems(get().userItems), aura, Math.random, get().recentAuraItems);
        const worn = Object.values(outfit).filter(Boolean) as string[];
        set((s) => ({
          auraId: aura.id,
          customAura: AURAS.some((x) => x.id === aura.id) ? undefined : aura,
          outfit,
          recentAuraItems: [...worn, ...s.recentAuraItems].slice(0, 15), // ~last 3 looks
        }));
      },
      setLook: (patch) => set((s) => ({ look: { ...s.look, ...patch } })),
    }),
    {
      name: 'pocket-closet.v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ userItems: s.userItems, outfit: s.outfit, look: s.look, auraId: s.auraId, customAura: s.customAura, recentAuraItems: s.recentAuraItems }),
    },
  ),
);

export const allItems = (userItems: Garment[]) => [...userItems, ...SEED_CLOSET];

export function useClosetItems() {
  const userItems = useCloset((s) => s.userItems);
  return useMemo(() => allItems(userItems), [userItems]);
}

/** The aura currently styling the avatar: a preset or one typed as a mood. */
export function useCurrentAura(): Aura | undefined {
  const auraId = useCloset((s) => s.auraId);
  const custom = useCloset((s) => s.customAura);
  return AURAS.find((a) => a.id === auraId) ?? (custom?.id === auraId ? custom : undefined);
}
