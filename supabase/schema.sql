create extension if not exists pgcrypto;

create table if not exists public.palettes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  keyword text,
  source text default 'manual',
  base_hex text,
  palette_json jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.palettes enable row level security;

create policy "Users can view their own palettes"
on public.palettes
for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert their own palettes"
on public.palettes
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can delete their own palettes"
on public.palettes
for delete
to authenticated
using (auth.uid() = user_id);

create policy "Users can update their own palettes"
on public.palettes
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

alter table public.palettes
alter column user_id set default auth.uid();
