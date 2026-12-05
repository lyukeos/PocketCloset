-- Pocket Closet M3: accent (second) colour on garments.
-- Paste into Supabase → SQL Editor → Run (after 0001). Safe to re-run.

alter table public.garments
  add column if not exists accent text check (accent is null or accent ~ '^#[0-9a-fA-F]{6}$');
