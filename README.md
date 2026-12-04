# Pocket Closet 🎀

*ma petite penderie* · a pocket-sized dress-up game made from your real closet.

Upload a photo of a piece of clothing and it becomes a garment your chibi avatar can wear. Your closet grows as you add pieces, and the **✨ aura** button styles an outfit from it to match a mood, like *Rosé Soirée* or *Pluie à Montmartre*.

One TypeScript codebase runs on **iOS, Android and the web** (Expo + React Native + react-native-web).

| Closet | Aura outfit | Photo → garment |
|---|---|---|
| ![Closet](docs/screenshots/closet.png) | ![Aura](docs/screenshots/aura.png) | ![Add a piece](docs/screenshots/add-piece.png) |

## Features (prototype)

- **Chibi avatar dress-up.** Tap any piece to try it on. Dresses replace top + bottom, and layers always stack in the right order.
- **Photo → garment.** The background is removed on-device, the dominant colour is read from a colour histogram, and the result is tailored onto a hand-drawn SVG silhouette (blouse, cardigan, skirt, trousers, A-line, slip, Mary Janes, boots, bow, beret) with a pattern fill (solid, stripes, gingham, polka, lace trim).
- **Aura outfits.** Six mood profiles. Every item is scored on colour fit (HSL distance to the aura palette, gentle on neutrals) and vibe overlap, then the outfit is built slot by slot with a harmony bonus. **↻ again** rerolls within the mood.
- **Saved closet.** Your own pieces persist locally (AsyncStorage).

## How it works

```
photo ──► cut-out (background mask) ──► colour + pattern hints ──► SVG template tinted ──► avatar layer
closet ──► score(item, aura) = 0.6·colourFit + 0.4·vibeFit ──► best dress | top+bottom ──► shoes ──► accessory
```

| Path | What lives there |
|---|---|
| `src/Avatar.tsx` | Chibi avatar and closet thumbnails |
| `src/garmentArt.tsx` | Vector garment templates, pattern fills, lace scallops |
| `src/pipeline.ts` | Photo analysis: background removal + dominant colour |
| `src/aura.ts` | Aura profiles and the outfit recommender |
| `src/AddPiece.tsx` | Upload sheet |

## Run it

```bash
npm install
npx expo start        # press w for web, or scan the QR code with Expo Go
```

## Roadmap

- **M1** Real art + app shell: Expo Router screens, polished avatar with hair/skin options, more silhouettes
- **M2** Accounts + cloud closet (Supabase auth, storage, sync)
- **M3** Smart upload: segmentation model + vision-LLM tagging
- **M4** Aura 2.0: free-text moods, saved looks, shareable outfit cards
- **M5** Ship: TestFlight / Play testing via EAS, web deploy

Photo analysis currently runs on web; on phones you pick the colour by hand until M3 moves it server-side.

## License

MIT
