begin;

-- Small private JPEGs are derived from originals. No extra Storage object or
-- public URL is needed; deleting an asset also deletes its preview.
create table if not exists public.asset_previews (
  asset_id uuid primary key references public.assets(id) on delete cascade,
  jpeg text not null check (
    octet_length(jpeg) between 8 and 100000
    and jpeg ~ '^/9j/[A-Za-z0-9+/]+={0,2}$'
  )
);
alter table public.asset_previews enable row level security;
revoke all on public.asset_previews from public, anon, authenticated;
grant select, insert on public.asset_previews to authenticated;

drop policy if exists read_asset_previews on public.asset_previews;
create policy read_asset_previews on public.asset_previews
for select to authenticated using (
  exists (
    select 1 from public.assets a
    join public.moments m on m.id = a.moment_id
    join public.students s on s.id = m.student_id
    join public.family_members fm on fm.family_id = s.family_id
    where a.id = asset_id and a.status = 'ready'
      and (a.mime like 'image/%' or a.mime like 'video/%')
      and s.archived_at is null
      and fm.user_id = (select auth.uid()) and fm.status = 'active'
  )
);

drop policy if exists insert_asset_previews on public.asset_previews;
create policy insert_asset_previews on public.asset_previews
for insert to authenticated with check (
  exists (
    select 1 from public.assets a
    join public.moments m on m.id = a.moment_id
    join public.students s on s.id = m.student_id
    join public.family_members fm on fm.family_id = s.family_id
    where a.id = asset_id and a.status = 'ready'
      and (a.mime like 'image/%' or a.mime like 'video/%')
      and a.created_by = (select auth.uid())
      and s.archived_at is null
      and fm.user_id = (select auth.uid()) and fm.status = 'active'
      and fm.role in ('owner','editor')
  )
);
commit;
