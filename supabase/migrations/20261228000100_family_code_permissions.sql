begin;
create function public.issue_family_code(fid uuid, access_role text) returns text
language plpgsql security definer set search_path='' as $$
declare pin text; digest bytea;
begin
 if access_role not in ('viewer','editor') or access_role is null then raise invalid_parameter_value; end if;
 perform 1 from public.families where id=fid and owner_id=auth.uid() for update;
 if not found then raise insufficient_privilege; end if;
 if (select count(*) from public.invitations where family_id=fid and revoked_at is null
   and (used_at is not null or expires_at>now())) >= 2 then raise exception 'invite_limit'; end if;
 loop
  pin:=lpad(((('x'||left(replace(gen_random_uuid()::text,'-',''),8))::bit(32)::bigint)%1000000)::text,6,'0');
  digest:=sha256(convert_to('family-v1:'||pin,'UTF8'));
  insert into public.invitations(family_id,label,role,email_hash,token_hash,expires_at)
   values(fid,'Everfolio',access_role,sha256(convert_to(gen_random_uuid()::text,'UTF8')),digest,now()+interval '10 minutes')
   on conflict(token_hash) do nothing;
  exit when found;
 end loop;
 return pin;
end $$;
revoke all on function public.issue_family_code(uuid,text) from public,anon;
grant execute on function public.issue_family_code(uuid,text) to authenticated;

create or replace function public.reserve_family_code(pin text, address text) returns uuid
language plpgsql security definer set search_path='' as $$
declare k text; n integer; ticket uuid;
begin
 if pin !~ '^[0-9]{6}$' or address is null then return null; end if;
 delete from private.code_attempts where started < now()-interval '15 minutes';
 foreach k in array array['global',encode(sha256(convert_to(address,'UTF8')),'hex')] loop
  insert into private.code_attempts values(k,now(),1) on conflict(bucket) do update
  set attempts=private.code_attempts.attempts+1 returning attempts into n;
  if n > (case when k='global' then 60 else 5 end) then return null; end if;
 end loop;
 update public.invitations set used_at=now() where token_hash=sha256(convert_to('family-v1:'||pin,'UTF8'))
  and role in ('viewer','editor') and revoked_at is null and used_at is null and expires_at>now() returning id into ticket;
 return ticket;
end $$;
create or replace function public.activate_family_code(ticket uuid, actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare fid uuid; assigned_role text;
begin
 update public.invitations set accepted_by=actor where id=ticket and revoked_at is null and role in ('viewer','editor')
  and accepted_by is null and used_at>now()-interval '90 seconds' returning family_id, role into fid, assigned_role;
 if not found then raise insufficient_privilege; end if;
 insert into public.family_members(family_id,user_id,role) values(fid,actor,assigned_role);
end $$;
create or replace function public.remove_entry(mid uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.moments m join public.students s on s.id=m.student_id
 join public.family_members fm using(family_id) where m.id=mid and fm.status='active' and fm.user_id=auth.uid()
 and (m.created_by=auth.uid() or m.status='published') and
 fm.role in ('owner','editor') for update of m;
 if not found then raise insufficient_privilege; end if;
 if exists(select from public.portfolios where settings->'ids' ? mid::text and not (settings ? 'memoryShare')) then raise exception 'portfolio_in_use'; end if;
 insert into public.erasure_queue(storage_key) select storage_key from public.assets where moment_id=mid on conflict do nothing;
 delete from public.assets where moment_id=mid;
 delete from public.moments where id=mid;
end $$;
commit;
