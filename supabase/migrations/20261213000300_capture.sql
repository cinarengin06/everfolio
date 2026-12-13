alter table public.families add quota_bytes bigint not null default 1000000000 check(quota_bytes>=0);
create table public.moments(
 id uuid primary key, student_id uuid not null references public.students,
 created_by uuid not null default auth.uid() references auth.users,
 title text not null check(length(trim(title)) between 1 and 160),
 description text not null default '' check(length(description)<=4000),
 category text not null check(category in ('memory','project','certificate','activity')),
 event_date text check(event_date ~ '^[1-9][0-9]{3}(-[0-9]{2}(-[0-9]{2})?)?$' and
 (event_date||case length(event_date) when 4 then '-01-01' when 7 then '-01' else '' end)::date is not null),
 school_year text, grade text, tags text[] not null default '{}',
 link text check(link ~ '^https://[^[:space:]]+$'),
 status text not null check(status in ('draft','published')),
 created_at timestamptz not null default now()
);
create index student_moments on public.moments(student_id,created_at);
create table public.assets(
 id uuid primary key, moment_id uuid not null references public.moments,
 created_by uuid not null references auth.users, storage_key text unique not null,
 mime text not null, bytes bigint not null check(bytes>0),
 status text not null check(status in ('reserved','quarantine','ready','failed','rejected')),
 expires_at timestamptz not null
);
create index moment_assets on public.assets(moment_id);
alter table public.moments enable row level security;
alter table public.assets enable row level security;
revoke all on public.moments,public.assets from public,anon,authenticated;
grant select on public.moments,public.assets to authenticated;
grant insert on public.moments to authenticated;
create policy read_moments on public.moments for select to authenticated using
 (student_id in(select id from public.students) and (status='published' or created_by=auth.uid()));
create policy add_moment on public.moments for insert to authenticated with check
 (created_by=auth.uid() and student_id in(select s.id from public.students s join public.family_members m using(family_id)
 where s.archived_at is null and m.role in ('owner','editor')));
create policy read_assets on public.assets for select to authenticated using
 (moment_id in(select id from public.moments));

insert into storage.buckets(id,name,public,file_size_limit) values('everfolio','everfolio',false,100000000);
create policy upload_reserved on storage.objects for insert to authenticated with check
 (bucket_id='everfolio' and exists(
 select from public.assets a join public.moments m on m.id=a.moment_id
 join public.students s on s.id=m.student_id join public.family_members fm using(family_id)
 where a.storage_key=name and a.created_by=auth.uid() and a.status='reserved' and a.expires_at>now()
 and fm.role in ('owner','editor') and s.archived_at is null
 and a.bytes=(metadata->>'size')::bigint and a.mime=metadata->>'mimetype'));
create policy download_clean on storage.objects for select to authenticated using
 (bucket_id='everfolio' and exists(select from public.assets a where a.storage_key=name and a.status='ready'));

create function public.reserve_asset(mid uuid,aid uuid,kind text,nbytes bigint)
returns text language plpgsql security definer set search_path='' as $$
declare f uuid; cap bigint; used bigint; k text; old public.assets;
begin
 select s.family_id,fa.quota_bytes into f,cap from public.moments m join public.students s on m.student_id=s.id
 join public.families fa on fa.id=s.family_id join public.family_members fm on fm.family_id=fa.id
 where m.id=mid and m.created_by=auth.uid() and fm.user_id=auth.uid() and fm.status='active'
 and fm.role in ('owner','editor') and s.archived_at is null for update of fa;
 if not found then raise insufficient_privilege; end if;
 if nbytes<1 or nbytes>(case when kind in ('image/jpeg','image/png','image/heic','image/webp') then 20000000
 when kind in ('video/mp4','video/quicktime') then 100000000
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
create function public.finish_asset(aid uuid,object_key text) returns text language plpgsql security definer set search_path='' as $$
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
revoke all on function public.reserve_asset(uuid,uuid,text,bigint), public.finish_asset(uuid,text) from public,anon;
grant execute on function public.reserve_asset(uuid,uuid,text,bigint), public.finish_asset(uuid,text) to authenticated;
grant select, update(status) on public.assets to service_role;
