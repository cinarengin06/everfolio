create table public.families (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users,
 name text not null check(length(trim(name)) between 1 and 80),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.family_members (
 family_id uuid references public.families on delete cascade,
 user_id uuid references auth.users on delete cascade,
 role text not null check(role in ('owner','editor','viewer')),
 status text not null default 'active' check(status in ('active','revoked')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(family_id,user_id)
);
create index member_lookup on public.family_members(user_id,family_id);
create table public.students (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.families on delete cascade,
 display_name text not null check(length(trim(display_name)) between 1 and 80),
 archived_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index student_family on public.students(family_id);
alter table public.family_members enable row level security;
alter table public.families enable row level security;
alter table public.students enable row level security;
revoke all on public.families,public.family_members,public.students from public,anon,authenticated;
grant select on public.families,public.family_members,public.students to authenticated;
grant insert(family_id,display_name),update(display_name,archived_at) on public.students to authenticated;
create policy own_membership on public.family_members for select to authenticated
 using (user_id=(select auth.uid()) and status='active');
create policy family_read on public.families for select to authenticated
 using (id in (select family_id from public.family_members));
create policy student_read on public.students for select to authenticated
 using (family_id in (select family_id from public.family_members));
create policy student_add on public.students for insert to authenticated
 with check (family_id in (select family_id from public.family_members where role in ('owner','editor')));
create policy student_edit on public.students for update to authenticated
 using (family_id in (select family_id from public.family_members where role in ('owner','editor')));
create function public.create_family(family_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); new_id uuid;
begin
 if actor is null then raise insufficient_privilege; end if;
 insert into public.families(owner_id,name) values(actor,trim(family_name)) returning id into new_id;
 insert into public.family_members(family_id,user_id,role) values(new_id,actor,'owner');
 return new_id;
end $$;
revoke all on function public.create_family(text) from public,anon;
grant execute on function public.create_family(text) to authenticated;
