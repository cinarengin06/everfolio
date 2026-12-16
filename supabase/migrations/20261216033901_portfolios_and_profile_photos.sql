alter table public.students add column photo_jpeg text
  check (length(photo_jpeg) <= 180000 and photo_jpeg ~ '^/9j/[A-Za-z0-9+/]+={0,2}$');
grant insert(photo_jpeg), update(photo_jpeg) on public.students to authenticated;

create table public.portfolios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  student_id uuid not null references public.students on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  settings jsonb not null check (jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 128000),
  created_at timestamptz not null default now()
);
alter table public.portfolios enable row level security;
revoke all on public.portfolios from public, anon, authenticated;
grant select, insert, delete on public.portfolios to authenticated;
grant update(title, settings) on public.portfolios to authenticated;
create policy own_portfolios on public.portfolios for all to authenticated
  using (owner_id = auth.uid() and exists(select 1 from public.students s where s.id = student_id and s.archived_at is null))
  with check (owner_id = auth.uid() and exists(select 1 from public.students s where s.id = student_id and s.archived_at is null));

create table public.published_portfolios (
  id uuid primary key references public.portfolios on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  description text not null check (length(trim(description)) between 1 and 4000),
  published_at timestamptz not null default now()
);
alter table public.published_portfolios enable row level security;
revoke all on public.published_portfolios from public, anon, authenticated;
grant select on public.published_portfolios to anon, authenticated;
grant insert(id,title,description), update(title,description), delete on public.published_portfolios to authenticated;
create policy public_portfolio_read on public.published_portfolios for select to anon, authenticated using (true);
create policy publish_own_portfolio on public.published_portfolios for all to authenticated
  using (exists(select 1 from public.portfolios p where p.id = published_portfolios.id))
  with check (exists(select 1 from public.portfolios p where p.id = published_portfolios.id));

create table public.portfolio_votes (
  portfolio_id uuid not null references public.published_portfolios on delete cascade,
  voter_id uuid not null default auth.uid() references auth.users on delete cascade,
  value smallint not null check (value in (-1,1)),
  primary key(portfolio_id,voter_id)
);
alter table public.portfolio_votes enable row level security;
revoke all on public.portfolio_votes from public, anon, authenticated;
grant select, insert, delete on public.portfolio_votes to authenticated;
grant update(value) on public.portfolio_votes to authenticated;
create policy own_portfolio_vote on public.portfolio_votes for all to authenticated
  using (voter_id = auth.uid()) with check (voter_id = auth.uid());

create schema if not exists private;
create function private.portfolio_score(pid uuid)
returns table(likes bigint, dislikes bigint)
language sql stable security definer set search_path = ''
as $$
  select count(*) filter (where value = 1), count(*) filter (where value = -1)
  from public.portfolio_votes where portfolio_id = pid;
$$;
revoke all on function private.portfolio_score(uuid) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.portfolio_score(uuid) to anon, authenticated;
create function public.portfolio_score(pid uuid)
returns table(likes bigint, dislikes bigint)
language sql stable security invoker set search_path = ''
as $$ select * from private.portfolio_score(pid); $$;
revoke all on function public.portfolio_score(uuid) from public;
grant execute on function public.portfolio_score(uuid) to anon, authenticated;
