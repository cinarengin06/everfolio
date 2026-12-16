begin;
-- The capture form permits an undated memory as well as partial dates.
alter table public.moments
  drop constraint moments_event_date_check,
  add constraint moments_event_date_check check (
    event_date is null or (
      event_date ~ '^[1-9][0-9]{3}(-[0-9]{2}(-[0-9]{2})?)?$'
      and (event_date || case length(event_date)
        when 4 then '-01-01' when 7 then '-01' else '' end)::date is not null
    )
  );

-- TUS preflight supplies contentLength. The stored object supplies size.
-- Keep the reservation, family, MIME and exact byte checks in both phases.
alter policy upload_reserved on storage.objects to authenticated
  with check (
    bucket_id = 'everfolio' and exists (
      select 1 from public.assets a
      join public.moments m on m.id = a.moment_id
      join public.students s on s.id = m.student_id
      join public.family_members fm on fm.family_id = s.family_id
      where a.storage_key = objects.name and a.created_by = auth.uid()
        and a.status = 'reserved' and a.expires_at > now()
        and fm.user_id = auth.uid() and fm.status = 'active'
        and fm.role in ('owner','editor') and s.archived_at is null
        and a.bytes = coalesce(objects.metadata->>'size', objects.metadata->>'contentLength')::bigint
        and a.mime = objects.metadata->>'mimetype'
    )
  );
commit;
