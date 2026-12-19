begin;
create table public.account_erasure (
 user_id uuid primary key references auth.users on delete cascade,
 requested_at timestamptz not null default now()
);
alter table public.account_erasure enable row level security;
revoke all on public.account_erasure from public,anon,authenticated;
grant select on public.account_erasure to service_role;
grant select(expires_at),delete on public.portfolio_links to service_role;

create function private.queue_original() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' or old.storage_key is distinct from new.storage_key then
  insert into public.erasure_queue(storage_key) values(old.storage_key) on conflict do nothing;
 end if;
 return null;
end $$;
create trigger queue_original after delete or update of storage_key on public.assets
 for each row execute function private.queue_original();

create function private.block_pending_member() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform 1 from auth.users where id=new.user_id for key share;
 if exists(select from public.account_erasure where user_id=new.user_id) then
  raise exception 'Deletion pending';
 end if;
 return new;
end $$;
create trigger block_pending_member before insert or update on public.family_members
 for each row execute function private.block_pending_member();

create function public.request_account_deletion(confirmation text) returns boolean
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 address text;
 removed text[];
 affected uuid[];
begin
 if confirmation is distinct from 'DELETE' or actor is null or not exists(
  select from jsonb_array_elements(auth.jwt()->'amr') a
  where a->>'method' in ('otp','magiclink') and (a->>'timestamp')::bigint >= extract(epoch from now()-interval '10 minutes')
 ) or not exists(select from auth.sessions where user_id=actor and id::text=auth.jwt()->>'session_id')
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
revoke all on function public.request_account_deletion(text) from public,anon;
grant execute on function public.request_account_deletion(text) to authenticated;
commit;
