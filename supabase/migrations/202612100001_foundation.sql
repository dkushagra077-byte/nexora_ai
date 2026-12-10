create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  goal text not null check (char_length(btrim(goal)) between 1 and 500),
  level text not null check (level in ('beginner','intermediate','advanced'))
);

create table public.graphs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  revision integer not null default 0,
  document jsonb not null default '{"nodes":[],"edges":[]}',
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(document->'nodes') = 'array' and jsonb_typeof(document->'edges') = 'array')
);

create index graphs_owner_idx on public.graphs(owner_id, updated_at desc);
alter table public.profiles enable row level security;
alter table public.graphs enable row level security;
revoke all on public.profiles, public.graphs from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.graphs to authenticated;

create policy profile_self on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy graph_owner on public.graphs for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
