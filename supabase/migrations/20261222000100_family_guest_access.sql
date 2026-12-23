begin;
alter table public.moments drop constraint if exists moments_category_check;
alter table public.moments add constraint moments_category_check check(category in ('memory','project','certificate','activity','achievement'));

-- The old email invitation endpoint must not bypass the two-slot limit.
revoke execute on function public.invite_adult(uuid,text,text,text) from authenticated;
create function public.issue_family_code(fid uuid) returns text
language plpgsql security definer set search_path='' as $$
declare pin text; digest bytea;
begin
 perform 1 from public.families where id=fid and owner_id=auth.uid() for update;
 if not found then raise insufficient_privilege; end if;
 if (select count(*) from public.invitations where family_id=fid and revoked_at is null
   and (used_at is not null or expires_at>now())) >= 2 then raise exception 'invite_limit'; end if;
 loop
  pin:=lpad(((('x'||left(replace(gen_random_uuid()::text,'-',''),8))::bit(32)::bigint)%1000000)::text,6,'0');
  digest:=sha256(convert_to('family-v1:'||pin,'UTF8'));
  insert into public.invitations(family_id,label,role,email_hash,token_hash,expires_at)
   values(fid,'Everfolio','viewer',sha256(convert_to(gen_random_uuid()::text,'UTF8')),digest,now()+interval '10 minutes')
   on conflict(token_hash) do nothing;
  exit when found;
 end loop;
 return pin;
end $$;
revoke all on function public.issue_family_code(uuid) from public,anon;
grant execute on function public.issue_family_code(uuid) to authenticated;

create table private.code_attempts(bucket text primary key, started timestamptz not null, attempts int not null);
revoke all on private.code_attempts from public,anon,authenticated;
create function public.reserve_family_code(pin text, address text) returns uuid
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
  and role='viewer' and revoked_at is null and used_at is null and expires_at>now() returning id into ticket;
 return ticket;
end $$;
create function public.activate_family_code(ticket uuid, actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare fid uuid;
begin
 update public.invitations set accepted_by=actor where id=ticket and revoked_at is null and role='viewer'
  and accepted_by is null and used_at>now()-interval '90 seconds' returning family_id into fid;
 if not found then raise insufficient_privilege; end if;
 insert into public.family_members(family_id,user_id,role) values(fid,actor,'viewer');
end $$;
revoke all on function public.reserve_family_code(text,text),public.activate_family_code(uuid,uuid) from public,anon,authenticated;
grant execute on function public.reserve_family_code(text,text),public.activate_family_code(uuid,uuid) to service_role;
create or replace function public.remove_entry(mid uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.moments m join public.students s on s.id=m.student_id
 join public.family_members fm using(family_id) where m.id=mid and fm.status='active' and fm.user_id=auth.uid()
 and (m.created_by=auth.uid() or m.status='published') and
 (fm.role='owner' or (fm.role='editor' and m.created_by=auth.uid())) for update of m;
 if not found then raise insufficient_privilege; end if;
 if exists(select from public.portfolios where settings->'ids' ? mid::text and not (settings ? 'memoryShare')) then raise exception 'portfolio_in_use'; end if;
 insert into public.erasure_queue(storage_key) select storage_key from public.assets where moment_id=mid on conflict do nothing;
 delete from public.assets where moment_id=mid;
 delete from public.moments where id=mid;
end $$;
create or replace function public.request_account_deletion(confirmation text) returns boolean
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 address text;
 removed text[];
 affected uuid[];
begin
 if confirmation is distinct from 'DELETE' or actor is null or (not exists(select 1 from auth.users where id=actor and raw_app_meta_data->>'family_guest'='true' and not exists(select from public.families where owner_id=actor)) and not exists(
  select from jsonb_array_elements(auth.jwt()->'amr') a
  where a->>'method' in ('otp','magiclink') and (a->>'timestamp')::bigint >= extract(epoch from now()-interval '10 minutes')
 )) or not exists(select from auth.sessions where user_id=actor and id::text=auth.jwt()->>'session_id')
 then raise exception 'Fresh email verification required'; end if;
 select email into strict address from auth.users where id=actor and email_confirmed_at is not null for update;
 insert into public.account_erasure(user_id) values(actor) on conflict do nothing;
 if not found then return true; end if;
 delete from public.family_members where user_id=actor;
 delete from public.invitations where accepted_by=actor or email_hash=sha256(convert_to(lower(trim(address)),'UTF8'));
 delete from public.portfolios where owner_id=actor;
 select array_agg(m.id::text) into removed from public.moments m join public.students s on s.id=m.student_id
 join public.families f on f.id=s.family_id where m.created_by=actor or f.owner_id=actor;
 select array_agg(id) into affected from public.portfolios where settings->'ids' ?| removed or settings->'edits' ?| removed;
 delete from public.portfolio_links where portfolio_id=any(affected);
 delete from public.published_portfolios where id=any(affected);
 update public.portfolios set settings=jsonb_set(jsonb_set(settings,'{ids}',(settings->'ids')-removed),
  '{edits}',coalesce(settings->'edits','{}'::jsonb)-removed) where id=any(affected);
 delete from public.assets where created_by=actor or moment_id::text=any(removed);
 delete from public.moments where id::text=any(removed);
 delete from public.families where owner_id=actor;
 delete from public.portfolio_votes where voter_id=actor;
 delete from public.portfolio_reports where reporter=actor;
 delete from public.activity_inbox where recipient=actor;
 delete from private.reviewers where user_id=actor;
 insert into public.erasure_queue(storage_key) select name from storage.objects
 where bucket_id='everfolio' and owner_id=actor::text on conflict do nothing;
 return true;
end $$;
-- Snapshots contain the old text and images. Close them when an entry is removed.
create function private.close_outdated_everfolio_shares() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if not (coalesce(new.settings->'ids','[]'::jsonb) @> coalesce(old.settings->'ids','[]'::jsonb)) then
  delete from public.portfolio_links where portfolio_id=old.id;
  delete from public.published_portfolios where id=old.id;
 end if;
 return new;
end $$;
revoke all on function private.close_outdated_everfolio_shares() from public,anon,authenticated;
create trigger close_outdated_everfolio_shares after update of settings on public.portfolios
for each row execute function private.close_outdated_everfolio_shares();
commit;
