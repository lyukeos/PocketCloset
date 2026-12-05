// Free-text mood ("first date in the rain") → an aura profile the on-device outfit picker can score against.
import { z } from 'npm:zod';
import { zodOutputFormat } from 'npm:@anthropic-ai/sdk/helpers/zod';
import { apiError, client, cors, json, MODEL } from '../_shared/claude.ts';

const Aura = z.object({
  name: z.string().describe('2-4 word evocative name, French touches welcome, e.g. "Rendez-vous sous la pluie"'),
  emoji: z.string().describe('one emoji'),
  blurb: z.string().describe('one playful lowercase line, under 60 characters'),
  palette: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).min(3).max(5).describe('clothing colours that fit the mood'),
  vibes: z.array(z.enum(['romantic', 'cozy', 'chic', 'playful', 'moody', 'fresh'])).min(1).max(3),
  prefersDress: z.number().min(0).max(1).describe('0 = trousers/separates, 1 = definitely a dress'),
  bg: z.string().regex(/^#[0-9a-fA-F]{6}$/).describe('very light pastel background tint for the stage'),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const { mood } = await req.json().catch(() => ({}));
  if (typeof mood !== 'string' || !mood.trim() || mood.length > 200) return json({ error: 'send a short mood' }, 400);

  try {
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: zodOutputFormat(Aura) },
      system: 'You are the stylist in a cute coquette, Paris-inspired dress-up game. Turn the player\'s mood into an outfit aura.',
      messages: [{ role: 'user', content: `Mood: ${mood.trim()}` }],
    });
    if (res.stop_reason === 'refusal' || !res.parsed_output) return json({ error: 'try a different mood' }, 422);
    return json(res.parsed_output);
  } catch (e) {
    console.error(e);
    return apiError(e);
  }
});
