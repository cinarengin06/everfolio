alter table public.moments add intelligence jsonb not null default '{}'::jsonb
 check(jsonb_typeof(intelligence)='object' and octet_length(intelligence::text)<=120000);
grant update(intelligence) on public.moments to authenticated;
create table public.erasure_queue(
 storage_key text primary key, queued_at timestamptz not null default now()
);
alter table public.erasure_queue enable row level security;
revoke all on public.erasure_queue from public,anon,authenticated;
grant select,delete on public.erasure_queue to service_role;
create function public.remove_entry(mid uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.moments m join public.students s on s.id=m.student_id
 join public.family_members fm using(family_id) where m.id=mid and fm.status='active' and fm.user_id=auth.uid()
 and (m.created_by=auth.uid() or m.status='published') and
 (fm.role='owner' or (fm.role='editor' and m.created_by=auth.uid())) for update of m;
 if not found then raise insufficient_privilege; end if;
 insert into public.erasure_queue(storage_key) select storage_key from public.assets where moment_id=mid on conflict do nothing;
 delete from public.assets where moment_id=mid;
 delete from public.moments where id=mid;
end $$;
revoke all on function public.remove_entry(uuid) from public,anon;
grant execute on function public.remove_entry(uuid) to authenticated;
create or replace function public.reserve_asset(mid uuid,aid uuid,kind text,nbytes bigint)
returns text language plpgsql security definer set search_path='' as $$
declare f uuid; cap bigint; used bigint; k text; old public.assets;
begin
 select s.family_id,fa.quota_bytes into f,cap from public.moments m join public.students s on m.student_id=s.id
 join public.families fa on fa.id=s.family_id join public.family_members fm on fm.family_id=fa.id
 where m.id=mid and (m.created_by=auth.uid() or m.status='published') and fm.user_id=auth.uid() and fm.status='active'
 and fm.role in ('owner','editor') and s.archived_at is null for update of fa;
 if not found then raise insufficient_privilege; end if;
 if nbytes<1 or nbytes>(case when kind in ('image/jpeg','image/png','image/heic','image/webp') then 20000000
 when kind in ('video/mp4','video/quicktime','video/webm','audio/mpeg','audio/mp4','audio/x-m4a','audio/wav','audio/x-wav','audio/ogg','audio/flac','audio/webm') then 100000000
 when kind in ('application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation') then 30000000 else 0 end)
 then raise exception 'invalid_file'; end if;
 select * into old from public.assets where id=aid for update;
 if found then
 if old.moment_id<>mid or old.created_by<>auth.uid() or old.mime<>kind or old.bytes<>nbytes then raise insufficient_privilege; end if;
 if old.status in ('ready','quarantine') then return ''; end if;
 if old.status='rejected' then raise exception 'rejected'; end if;
 if old.status='reserved' and old.expires_at>now() then return old.storage_key; end if;
 end if;
 select coalesce(sum(a.bytes),0) into used from public.assets a join public.moments m on m.id=a.moment_id
 join public.students s on m.student_id=s.id where s.family_id=f and
 (a.status in ('ready','quarantine') or (a.status='reserved' and a.expires_at>now()));
 if used+nbytes>cap then raise exception 'quota_exceeded'; end if;
 k:=f||'/'||mid||'/'||gen_random_uuid();
 if old.id is null then
 insert into public.assets values(aid,mid,auth.uid(),k,kind,nbytes,'reserved',now()+interval '1 hour');
 else
 update public.assets set status='reserved',storage_key=k,expires_at=now()+interval '1 hour' where id=aid;
 end if;
 return k;
end $$;
create or replace function public.finish_asset(aid uuid,object_key text) returns text language plpgsql security definer set search_path='' as $$
declare a public.assets; result text;
begin
 select * into a from public.assets where id=aid and storage_key=object_key and created_by=auth.uid()
 and moment_id in(select m.id from public.moments m join public.students s on s.id=m.student_id
 join public.family_members fm using(family_id) where fm.user_id=auth.uid() and fm.status='active' and fm.role in ('owner','editor')) for update;
 if not found then raise insufficient_privilege; end if;
 if a.status<>'reserved' then return a.status; end if;
 result:=case when a.expires_at>now() and exists(select from storage.objects where bucket_id='everfolio'
 and name=object_key and (metadata->>'size')::bigint=a.bytes and metadata->>'mimetype'=a.mime) then 'quarantine' else 'failed' end;
 update public.assets set status=result where id=aid;
 return result;
end $$;
