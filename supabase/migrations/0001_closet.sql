-- Pocket Closet: closet + profile tables and private photo storage.
-- Paste into Supabase → SQL Editor → Run. Safe to re-run.

-- ── Garments: one row per piece a user adds ─────────────────────────────
create table if not exists public.garments (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null,                 -- client-generated id (e.g. "u1733330000000")
  name       text not null check (char_length(name) <= 80),
  category   text not null check (category in ('top','bottom','dress','shoes','accessory')),
  shape      text not null,
  color      text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  pattern    text not null default 'solid',
  vibes      text[] not null default '{}',
  photo_path text,                          -- path inside the garment-photos bucket
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ── Profiles: avatar look + what is currently worn ───────────────────────
create table if not exists public.profiles (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  look       jsonb not null default '{}'::jsonb,
  outfit     jsonb not null default '{}'::jsonb,
  aura_id    text,
  updated_at timestamptz not null default now()
);

-- ── Row-level security: every user sees only their own rows ──────────────
alter table public.garments enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "own garments" on public.garments;
create policy "own garments" on public.garments
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ── Private bucket for garment photos, one folder per user ───────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('garment-photos', 'garment-photos', false, 5242880, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

drop policy if exists "own photos" on storage.objects;
create policy "own photos" on storage.objects
  for all to authenticated
  using (bucket_id = 'garment-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'garment-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
