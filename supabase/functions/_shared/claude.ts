import Anthropic from 'npm:@anthropic-ai/sdk';

// ANTHROPIC_API_KEY is a Supabase secret (`supabase secrets set ANTHROPIC_API_KEY=...`), never shipped to the app.
export const client = new Anthropic();
export const MODEL = 'claude-opus-5-5';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

/** Maps SDK errors to a short, client-safe message (most specific first). */
export function apiError(e: unknown): Response {
  if (e instanceof Anthropic.RateLimitError) return json({ error: 'busy, try again in a moment' }, 429);
  if (e instanceof Anthropic.BadRequestError) return json({ error: 'the request was rejected' }, 400);
  if (e instanceof Anthropic.APIError) return json({ error: `upstream error ${e.status}` }, 502);
  return json({ error: 'unexpected error' }, 500);
}
