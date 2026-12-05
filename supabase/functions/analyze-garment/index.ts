// Photo → garment tags with Claude vision. Called by signed-in users only (Supabase verifies the JWT).
import { z } from 'npm:zod';
import { zodOutputFormat } from 'npm:@anthropic-ai/sdk/helpers/zod';
import { apiError, client, cors, json, MODEL } from '../_shared/claude.ts';

const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const Garment = z.object({
  name: z.string().describe('Short cute name, 2-4 words, e.g. "Strawberry cardigan"'),
  category: z.enum(['top', 'bottom', 'dress', 'shoes', 'accessory']),
  shape: z.enum(['blouse', 'cardigan', 'sweater', 'skirt', 'pants', 'shorts', 'aline', 'slip', 'babydoll',
    'maryjane', 'boot', 'loafer', 'bow', 'beret', 'pearls']),
  color: Hex.describe('Main fabric colour'),
  accent: Hex.nullable().describe('Second colour of the print, or null for a solid piece'),
  pattern: z.enum(['solid', 'stripes', 'gingham', 'polka', 'lace']),
  vibes: z.array(z.enum(['romantic', 'cozy', 'chic', 'playful', 'moody', 'fresh'])).min(1).max(3),
});

const SYSTEM = `You tag clothing photos for a cute dress-up closet app. Look at the single garment in the photo and
describe it with the closest options from the schema. Silhouettes by category:
top: blouse (short sleeves / shirt / tee), cardigan (open front, long sleeves), sweater (knit pullover);
bottom: skirt, pants (long trousers, jeans), shorts; dress: aline (fitted top, flared skirt, sleeves), slip (thin straps),
babydoll (empire waist, short); shoes: maryjane (flats, ballet, sneakers), boot, loafer; accessory: bow (any hair accessory),
beret (any hat), pearls (any necklace or jewellery). Colours are the real fabric colours as hex, ignoring background and shadows.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const { image, mediaType } = await req.json().catch(() => ({}));
  if (typeof image !== 'string' || image.length > 6_000_000) return json({ error: 'send a base64 image under ~4 MB' }, 400);
  const media = ['image/jpeg', 'image/png', 'image/webp'].includes(mediaType) ? mediaType : 'image/jpeg';

  try {
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: zodOutputFormat(Garment) },
      system: SYSTEM,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: media, data: image } },
          { type: 'text', text: 'Tag this garment.' },
        ],
      }],
    });
    if (res.stop_reason === 'refusal' || !res.parsed_output) return json({ error: 'could not read this photo' }, 422);
    return json(res.parsed_output);
  } catch (e) {
    console.error(e);
    return apiError(e);
  }
});
