alter table public.students add school text check(length(school)<=120), add grade text check(length(grade)<=32);
grant insert(school,grade),update(school,grade) on public.students to authenticated;

create table public.invitations (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.families on delete cascade,
 label text not null check(length(trim(label)) between 1 and 80),
 role text not null check(role in ('editor','viewer')),
 email_hash bytea not null, token_hash bytea not null unique,
 expires_at timestamptz not null default now()+interval '48 hours',
 used_at timestamptz, accepted_by uuid references auth.users on delete cascade, revoked_at timestamptz
);
alter table public.invitations enable row level security;
revoke all on public.invitations from public,anon,authenticated;
grant select(id,family_id,label,role,expires_at,used_at,revoked_at) on public.invitations to authenticated;
create policy owner_list on public.invitations for select to authenticated using
 (family_id in (select id from public.families where owner_id=auth.uid()));

create function public.invite_adult(fid uuid,address text,nickname text,access_role text)
returns text language plpgsql security definer set search_path='' as $$
declare code text:=gen_random_uuid()::text;
begin
 if not exists(select from public.families where id=fid and owner_id=auth.uid()) then raise insufficient_privilege; end if;
 if trim(address) !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise invalid_parameter_value; end if;
 insert into public.invitations(family_id,label,role,email_hash,token_hash)
 values(fid,trim(nickname),access_role,sha256(convert_to(lower(trim(address)),'UTF8')),sha256(convert_to(code,'UTF8')));
 return code;
end $$;

create function public.join_family(code text) returns uuid language plpgsql security definer set search_path='' as $$
declare inv public.invitations; actor uuid:=auth.uid();
begin
 select * into inv from public.invitations where token_hash=sha256(convert_to(trim(code),'UTF8'))
 and used_at is null and revoked_at is null and expires_at>now()
 and email_hash=(select sha256(convert_to(lower(trim(email)),'UTF8')) from auth.users where id=actor and email_confirmed_at is not null)
 for update;
 if not found then raise insufficient_privilege; end if;
 insert into public.family_members(family_id,user_id,role) values(inv.family_id,actor,inv.role)
 on conflict(family_id,user_id) do update set status='active',role=excluded.role,updated_at=now()
 where family_members.status='revoked' and family_members.role<>'owner';
 if not found then raise insufficient_privilege; end if;
 update public.invitations set used_at=now(),accepted_by=actor where id=inv.id;
 update public.invitations set revoked_at=now() where family_id=inv.family_id and email_hash=inv.email_hash and used_at is null and revoked_at is null;
 return inv.family_id;
end $$;

create function public.cancel_access(invite_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare inv public.invitations;
begin
 update public.invitations set revoked_at=now() where id=invite_id and revoked_at is null
 and family_id in (select id from public.families where owner_id=auth.uid()) returning * into inv;
 if not found then raise insufficient_privilege; end if;
 update public.family_members set status='revoked',updated_at=now()
 where family_id=inv.family_id and user_id=inv.accepted_by and role<>'owner';
end $$;
revoke all on function public.invite_adult(uuid,text,text,text),public.join_family(text),public.cancel_access(uuid) from public,anon;
grant execute on function public.invite_adult(uuid,text,text,text),public.join_family(text),public.cancel_access(uuid) to authenticated;
