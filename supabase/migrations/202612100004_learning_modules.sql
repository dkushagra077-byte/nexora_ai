create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  question text not null check (char_length(btrim(question)) between 1 and 200),
  answer text not null check (char_length(btrim(answer)) between 1 and 2000),
  source_concept text not null default '' check (char_length(source_concept) <= 120),
  due_at timestamptz not null default now(),
  streak integer not null default 0 check (streak >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.research_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  doi text not null check (char_length(btrim(doi)) between 3 and 250),
  url text not null check (url ~ '^https://'),
  title text not null check (char_length(btrim(title)) between 1 and 500),
  authors text[] not null default '{}',
  publication text,
  year integer check (year is null or year between 1000 and 2200),
  topic text not null default '' check (char_length(topic) <= 200),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  unique (owner_id, doi)
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('tutor', 'debate', 'quiz', 'lab', 'roadmap')),
  topic text not null check (char_length(btrim(topic)) between 1 and 200),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  payload jsonb not null default '{}',
  score integer check (score is null or score between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  concept text not null check (char_length(btrim(concept)) between 1 and 120),
  mastery integer not null default 0 check (mastery between 0 and 100),
  last_activity text not null default 'study' check (char_length(btrim(last_activity)) between 1 and 60),
  updated_at timestamptz not null default now(),
  unique (owner_id, concept)
);

create index flashcards_owner_due_idx on public.flashcards(owner_id, due_at asc);
create index research_items_owner_idx on public.research_items(owner_id, created_at desc);
create index study_sessions_owner_idx on public.study_sessions(owner_id, updated_at desc);
create index learning_progress_owner_idx on public.learning_progress(owner_id, updated_at desc);

alter table public.flashcards enable row level security;
alter table public.research_items enable row level security;
alter table public.study_sessions enable row level security;
alter table public.learning_progress enable row level security;

revoke all on public.flashcards, public.research_items, public.study_sessions, public.learning_progress from anon, authenticated;
grant select, insert, update, delete on public.flashcards to authenticated;
grant select, insert, update, delete on public.research_items to authenticated;
grant select, insert, update, delete on public.study_sessions to authenticated;
grant select, insert, update, delete on public.learning_progress to authenticated;

create policy flashcards_owner on public.flashcards for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy research_items_owner on public.research_items for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy study_sessions_owner on public.study_sessions for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy learning_progress_owner on public.learning_progress for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
