begin;

create table if not exists public.push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  expo_push_token text not null check (expo_push_token like 'ExponentPushToken[%'),
  platform text not null check (platform = 'android'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, expo_push_token)
);
create index if not exists push_devices_user_id_idx on public.push_devices(user_id);
alter table public.push_devices enable row level security;
revoke all on public.push_devices from public, anon, authenticated;
grant select, insert, update, delete on public.push_devices to authenticated;
create policy push_devices_read_own on public.push_devices
  for select to authenticated using (user_id = (select auth.uid()));
create policy push_devices_insert_own on public.push_devices
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy push_devices_update_own on public.push_devices
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy push_devices_delete_own on public.push_devices
  for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.push_outbox (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users on delete cascade,
  portfolio_id uuid not null references public.published_portfolios(id) on delete cascade,
  actor_name text not null,
  student_name text not null,
  portfolio_title text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_outbox_created_at_idx on public.push_outbox(created_at desc);
alter table public.push_outbox enable row level security;
revoke all on public.push_outbox from public, anon, authenticated;

create or replace function private.enqueue_portfolio_like_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient uuid;
  liker text;
  student text;
  title text;
begin
  if new.value <> 1 then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.value = 1 then
    return new;
  end if;

  select p.owner_id,
         coalesce(
           nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
           nullif(trim(u.raw_user_meta_data->>'name'), ''),
           nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
           'Birisi'
         ),
         s.display_name,
         pp.title
    into recipient, liker, student, title
    from public.portfolios p
    join public.published_portfolios pp on pp.id = p.id
    join public.students s on s.id = p.student_id
    join auth.users u on u.id = new.voter_id
   where p.id = new.portfolio_id
     and p.owner_id <> new.voter_id
     and s.archived_at is null;

  if recipient is not null then
    insert into public.push_outbox(
      recipient_id, portfolio_id, actor_name, student_name, portfolio_title
    ) values (recipient, new.portfolio_id, liker, student, title);
  end if;
  return new;
end;
$$;

drop trigger if exists portfolio_like_push on public.portfolio_votes;
create trigger portfolio_like_push
  after insert or update of value on public.portfolio_votes
  for each row execute function private.enqueue_portfolio_like_push();

commit;
