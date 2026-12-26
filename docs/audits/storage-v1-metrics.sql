-- Operator-only read-only report. Run against an isolated database or an
-- explicitly approved read-only session. Do not expose through a client RPC.
begin read only;

-- Product quota and recorded bytes by family and media type.
select s.family_id, split_part(a.mime, '/', 1) as media_type,
       count(*) filter (where a.status = 'ready') as ready_files,
       coalesce(sum(a.bytes) filter (where a.status = 'ready'), 0) as ready_bytes,
       coalesce(sum(a.bytes) filter (where a.status = 'quarantine'), 0) as quarantined_bytes,
       coalesce(sum(a.bytes) filter (where a.status = 'reserved' and a.expires_at > now()), 0) as reserved_bytes,
       count(*) filter (where a.status = 'failed') as failed_assets,
       max(a.bytes) as largest_declared_bytes
from public.assets a
join public.moments m on m.id = a.moment_id
join public.students s on s.id = m.student_id
group by s.family_id, split_part(a.mime, '/', 1);

-- Physical object inventory based on Storage metadata, including pending work.
select count(*) as objects,
       coalesce(sum(case when (o.metadata->>'size') ~ '^[0-9]+$'
         then (o.metadata->>'size')::numeric end), 0) as stored_bytes,
       count(*) filter (where not coalesce((o.metadata->>'size') ~ '^[0-9]+$', false)) as unknown_sizes,
       count(*) filter (where q.storage_key is not null) as queued_objects,
       count(*) filter (where a.id is null and q.storage_key is null) as untracked_objects,
       count(*) filter (where a.status = 'reserved' and a.expires_at <= now()) as expired_reservation_objects
from storage.objects o
left join public.assets a on a.storage_key = o.name
left join public.erasure_queue q on q.storage_key = o.name
where o.bucket_id = 'everfolio';

select count(*) as queued_keys, min(queued_at) as oldest_request
from public.erasure_queue;

commit;
