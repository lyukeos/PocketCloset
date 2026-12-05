# Pocket Closet 🎀

*ma petite penderie* · a pocket-sized dress-up game made from your real closet.

Upload a photo of a piece of clothing and it becomes a garment your chibi avatar can wear. Your closet grows as you add pieces, and the **✨ aura** button styles an outfit from it to match a mood, like *Rosé Soirée* or *Pluie à Montmartre*.

One TypeScript codebase runs on **iOS, Android and the web** (Expo + React Native + react-native-web).

| Closet | Aura outfit | Your avatar | Photo → garment |
|---|---|---|---|
| ![Closet](docs/screenshots/closet.png) | ![Aura](docs/screenshots/aura.png) | ![Avatar](docs/screenshots/avatar.png) | ![Add a piece](docs/screenshots/add-piece.png) |

## Features

- **Three tabs + a modal.** *Penderie* (closet + dress-up), *Aura* (mood outfits) and *Moi* (avatar), with *Add a piece* as a modal, all on Expo Router.
- **Your avatar.** Three hairstyles (long, Parisian bob, ribbon pigtails), six hair colours and five skin tones.

- **Chibi avatar dress-up.** Tap any piece to try it on. Dresses replace top + bottom, and layers always stack in the right order.
- **Photo → garment.** On-device and free: the background is flood-filled away from the photo's edges, k-means finds the main and accent colours, stripes / gingham / polka dots are detected from how the colours alternate, and the silhouette (top, trousers, dress, skirt, shoes…) is guessed from the cut-out's shape. The result is tailored onto a hand-drawn SVG silhouette (blouse, cardigan, sweater, skirt, trousers, shorts, A-line, slip, babydoll, Mary Janes, boots, loafers, bow, beret, pearls) with a pattern fill (solid, stripes, gingham, polka, lace trim).
- **Optional AI stylist.** Two Supabase Edge Functions call Claude to tag a photo and to turn a typed mood into an aura. Off by default; the app always falls back to the on-device results.
- **Aura outfits.** Type any mood ("first date in the rain") or pick one of six presets. Typed moods blend the presets their words point at, plus any colours you name. Every item is scored on colour fit (HSL distance to the aura palette, gentle on neutrals) and vibe overlap, then the outfit is built slot by slot with a harmony bonus. Pieces from your last few looks score a little lower, so **↻ another look** rotates through your closet.
- **Saved closet.** Your pieces, outfit and avatar persist locally (Zustand + AsyncStorage).

## How it works

```
photo ──► cut-out (background mask) ──► colour + pattern hints ──► SVG template tinted ──► avatar layer
closet ──► score(item, aura) = 0.6·colourFit + 0.4·vibeFit ──► best dress | top+bottom ──► shoes ──► accessory
```

| Path | What lives there |
|---|---|
| `src/app/` | Expo Router screens: `(tabs)/index` closet, `(tabs)/aura`, `(tabs)/me`, `add` modal |
| `src/lib/` | Supabase client and the sync engine |
| `supabase/migrations/` | Database schema, RLS policies, storage bucket |
| `src/store.ts` | Zustand store (closet, outfit, avatar look), persisted |
| `src/components/Avatar.tsx` | Chibi avatar (hair, skin) and closet thumbnails |
| `src/components/garmentArt.tsx` | Vector garment templates, pattern fills, lace scallops |
| `src/lib/analyze.ts` | Photo analysis: cut-out, colours, pattern, silhouette, vibes |
| `src/lib/mood.ts`, `src/lib/ai.ts` | Typed-mood auras (offline) and the optional AI helpers |
| `supabase/functions/` | Edge Functions for AI tagging and moods |
| `src/aura.ts` | Aura profiles and the outfit recommender |

## Run it

```bash
npm install
cp .env.example .env.local   # add your Supabase URL + publishable key (optional)
npx expo start               # press w for web, or scan the QR code with Expo Go
```

### Cloud sync (Supabase)

1. In the Supabase dashboard, open **SQL Editor**, paste [`supabase/migrations/0001_closet.sql`](supabase/migrations/0001_closet.sql) and run it. It creates `garments` and `profiles` tables plus a private `garment-photos` bucket, all locked to the signed-in user with row-level security.
2. Put `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` in `.env.local`.
3. Open **Moi → sign in to sync**. Anything added while signed out is uploaded on first sign-in; after that, edits, outfit and avatar look sync automatically.

Without the env vars the app runs fully offline.

### AI stylist (optional, uses the Claude API)

```bash
supabase secrets set ANTHROPIC_API_KEY=...        # stays on the server, never in the app
supabase functions deploy analyze-garment && supabase functions deploy mood-to-aura
```

Then run [`supabase/migrations/0002_accent.sql`](supabase/migrations/0002_accent.sql) and set `EXPO_PUBLIC_AI=1` in `.env.local`. Only signed-in users can call the functions.

## Tests

```bash
npm test        # photo analysis on synthetic photos, mood parsing, aura variety
```

## Roadmap

- **M1** ✅ App shell: Expo Router tabs, avatar hair/skin options, 15 silhouettes
- **M2** ✅ Accounts + cloud closet (Supabase auth, RLS tables, private photo storage, sync)
- **M3** ✅ Smart upload: on-device pattern + silhouette detection, optional Claude tagging, typed moods
- **M4** Saved looks, outfit of the day, shareable outfit cards
- **M5** Ship: TestFlight / Play testing via EAS, web deploy

On-device photo analysis runs on web; on phones the AI stylist does the tagging (or you pick by hand when it is off).

## License

MIT
