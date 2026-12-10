create table public.graph_versions (
  graph_id uuid not null references public.graphs(id) on delete cascade,
  revision integer not null,
  created_at timestamptz not null default now(),
  document jsonb not null,
  primary key (graph_id, revision)
);

alter table public.graph_versions enable row level security;
revoke all on public.graph_versions from anon, authenticated;
grant select on public.graph_versions to authenticated;
create policy version_owner on public.graph_versions for select to authenticated
  using (exists (select 1 from public.graphs where id = graph_id and owner_id = (select auth.uid())));

create function public.capture_graph_version() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.id <> old.id or new.owner_id <> old.owner_id or new.revision <> old.revision + 1 then
      raise exception 'Graph updates must preserve ownership and increment the revision.' using errcode = '23514';
    end if;
  elsif new.revision <> 0 then
    raise exception 'New graphs must start at revision zero.' using errcode = '23514';
  end if;
  insert into public.graph_versions (graph_id, revision, document)
    values (new.id, new.revision, new.document);
  return new;
end;
$$;
revoke all on function public.capture_graph_version() from public, anon, authenticated;

insert into public.graph_versions (graph_id, revision, created_at, document)
select id, revision, updated_at, document from public.graphs;
create trigger graph_version_saved after insert or update on public.graphs
  for each row execute function public.capture_graph_version();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.graphs;
  end if;
end;
$$;
