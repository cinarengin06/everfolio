begin;
create table if not exists public.portfolio_links(
 id uuid primary key default gen_random_uuid(), portfolio_id uuid not null references public.portfolios on delete cascade,
 expires_at timestamptz not null check(expires_at<=now()+interval '31 days'),
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=16000000)
);
alter table public.portfolio_links enable row level security;
revoke all on public.portfolio_links from anon, authenticated, public;
grant select,delete,insert(portfolio_id,expires_at,snapshot) on public.portfolio_links to authenticated;
create policy manage_link on public.portfolio_links for all to authenticated
 using(exists(select 1 from public.portfolios p where p.id=portfolio_id))
 with check(exists(select 1 from public.portfolios p where p.id=portfolio_id));
create index on public.portfolio_links(portfolio_id);

create table if not exists public.portfolio_reports(
 portfolio_id uuid not null references public.published_portfolios on delete cascade,
 reporter uuid not null default auth.uid() references auth.users on delete cascade,
 reason text not null check(length(trim(reason)) between 1 and 500),
 created_at timestamptz not null default now(),primary key(portfolio_id,reporter)
);
alter table public.portfolio_reports enable row level security;
revoke all on public.portfolio_reports from anon,authenticated,public;
grant insert(portfolio_id,reason), select on public.portfolio_reports to authenticated;
create policy report_content on public.portfolio_reports for insert to authenticated with check(reporter=auth.uid());
create policy own_reports on public.portfolio_reports for select to authenticated using(reporter=auth.uid());

create table if not exists private.reviewers(user_id uuid primary key references auth.users on delete cascade);
alter table private.reviewers enable row level security;
revoke all on private.reviewers from public,anon,authenticated;
create function public.review_publications(target uuid default null,decision text default null) returns jsonb
 language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from private.reviewers where user_id=auth.uid()) then return null; end if;
 if exists(select 1 from public.portfolio_reports where portfolio_id=target) then
   if decision='remove' then delete from public.published_portfolios where id=target;
   elsif decision='dismiss' then delete from public.portfolio_reports where portfolio_id=target; end if;
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'title',p.title,'reason',r.reason)) from public.portfolio_reports r join public.published_portfolios p on p.id=r.portfolio_id),'[]'::jsonb);
end $$;
revoke all on function public.review_publications(uuid,text) from public,anon;
grant execute on function public.review_publications(uuid,text) to authenticated;

create function public.read_presentation(token uuid) returns jsonb
 language sql stable security definer set search_path='' as $$
 select l.snapshot from public.portfolio_links l join public.portfolios p on p.id=l.portfolio_id
 join public.students s on s.id=p.student_id join public.family_members m on m.family_id=s.family_id and m.user_id=p.owner_id
 where l.id=token and l.expires_at>now() and s.archived_at is null and m.status='active' limit 1
$$;
revoke all on function public.read_presentation(uuid) from public;
grant execute on function public.read_presentation(uuid) to anon,authenticated;

create table public.activity_inbox(
 id uuid primary key default gen_random_uuid(), recipient uuid not null references auth.users on delete cascade,
 kind text not null, moment_id uuid references public.moments on delete cascade,
 portfolio_id uuid references public.portfolios on delete cascade,created_at timestamptz not null default now(),
 seen boolean not null default false
);
create index on public.activity_inbox(recipient,created_at desc);
alter table public.activity_inbox enable row level security;
revoke all on public.activity_inbox from public,anon,authenticated;
grant select,update(seen) on public.activity_inbox to authenticated;
create policy read_inbox on public.activity_inbox for all to authenticated using(recipient=auth.uid() and
 (moment_id is null or exists(select 1 from public.moments m where m.id=moment_id)) and
 (portfolio_id is null or exists(select 1 from public.portfolios p where p.id=portfolio_id)));
create function private.record_activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='moments' then
   if new.status='published' then
     insert into public.activity_inbox(recipient,kind,moment_id)
     select f.user_id,case when tg_op='INSERT' then 'memory' else 'edit' end,new.id
     from public.family_members f join public.students s on s.family_id=f.family_id
     where s.id=new.student_id and f.status='active' and f.user_id<>auth.uid();
   end if;
 elsif tg_table_name='portfolio_votes' then
   insert into public.activity_inbox(recipient,kind,portfolio_id)
   select owner_id,case when new.value=1 then 'like' else 'dislike' end,new.portfolio_id
   from public.portfolios where id=new.portfolio_id and owner_id<>auth.uid();
 end if;
 return new;
end $$;
create trigger memory_activity after insert or update of title,description,status,event_date on public.moments for each row execute function private.record_activity();
create trigger vote_activity after insert or update of value on public.portfolio_votes for each row execute function private.record_activity();
commit;
