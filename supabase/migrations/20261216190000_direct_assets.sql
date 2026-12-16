begin;
create or replace function public.finish_asset(aid uuid,object_key text) returns text language plpgsql security definer set search_path='' as $$
declare a public.assets; result text;
begin
 select * into a from public.assets where id=aid and storage_key=object_key and created_by=auth.uid()
 and moment_id in(select m.id from public.moments m join public.students s on s.id=m.student_id
 join public.family_members fm using(family_id) where fm.user_id=auth.uid() and fm.status='active' and fm.role in ('owner','editor')) for update;
 if not found then raise insufficient_privilege; end if;
 if a.status<>'reserved' then return a.status; end if;
 result:=case when a.expires_at>now() and exists(select from storage.objects where bucket_id='everfolio'
 and name=object_key and (metadata->>'size')::bigint=a.bytes and metadata->>'mimetype'=a.mime) then 'ready' else 'failed' end;
 update public.assets set status=result where id=aid;
 return result;
end $$;

-- Keep the existing family access policy and metadata checks for earlier uploads.
update public.assets a set status='ready'
where a.status='quarantine' and exists (
  select 1 from storage.objects o where o.bucket_id='everfolio'
  and o.name=a.storage_key and (o.metadata->>'size')::bigint=a.bytes
  and o.metadata->>'mimetype'=a.mime
);
commit;
