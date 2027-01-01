-- Apply to Everfolio after reviewing existing policies. No user data is modified by this patch.
begin;
-- Access is based solely on active membership of the student's family.
drop policy if exists own_portfolios on public.portfolios;
drop policy if exists family_portfolio_read on public.portfolios;
drop policy if exists family_portfolio_add on public.portfolios;
drop policy if exists family_portfolio_edit on public.portfolios;
drop policy if exists family_portfolio_remove on public.portfolios;
create policy family_portfolio_read on public.portfolios for select to authenticated using (
  exists(select 1 from public.students s join public.family_members fm using (family_id)
    where s.id=portfolios.student_id and s.archived_at is null
      and fm.user_id=(select auth.uid()) and fm.status='active')
  and (not (settings ? 'memoryShare') or owner_id=(select auth.uid()))
);
create policy family_portfolio_add on public.portfolios for insert to authenticated with check (
  owner_id=(select auth.uid()) and exists(select 1 from public.students s join public.family_members fm using (family_id)
    where s.id=portfolios.student_id and s.archived_at is null and fm.user_id=(select auth.uid())
      and fm.status='active' and fm.role in ('owner','editor'))
);
create policy family_portfolio_edit on public.portfolios for update to authenticated using (
  exists(select 1 from public.students s join public.family_members fm using (family_id)
    where s.id=portfolios.student_id and s.archived_at is null and fm.user_id=(select auth.uid())
      and fm.status='active' and fm.role in ('owner','editor'))
  and (not (settings ? 'memoryShare') or owner_id=(select auth.uid()))
) with check (
  exists(select 1 from public.students s join public.family_members fm using (family_id)
    where s.id=portfolios.student_id and s.archived_at is null and fm.user_id=(select auth.uid())
      and fm.status='active' and fm.role in ('owner','editor'))
  and (not (settings ? 'memoryShare') or owner_id=(select auth.uid()))
);
create policy family_portfolio_remove on public.portfolios for delete to authenticated using (
  exists(select 1 from public.students s join public.family_members fm using (family_id)
    where s.id=portfolios.student_id and s.archived_at is null and fm.user_id=(select auth.uid())
      and fm.status='active' and fm.role in ('owner','editor'))
  and (not (settings ? 'memoryShare') or owner_id=(select auth.uid()))
);
-- The existing public SELECT policy stays in place. Do not let a viewer publish or revoke.
drop policy if exists publish_own_portfolio on public.published_portfolios;
drop policy if exists family_publication_write on public.published_portfolios;
create policy family_publication_write on public.published_portfolios for all to authenticated using (
  exists(select 1 from public.portfolios p join public.students s on s.id=p.student_id
    join public.family_members fm using(family_id) where p.id=published_portfolios.id
      and s.archived_at is null and fm.user_id=(select auth.uid()) and fm.status='active'
      and fm.role in ('owner','editor') and not (p.settings ? 'memoryShare'))
) with check (
  exists(select 1 from public.portfolios p join public.students s on s.id=p.student_id
    join public.family_members fm using(family_id) where p.id=published_portfolios.id
      and s.archived_at is null and fm.user_id=(select auth.uid()) and fm.status='active'
      and fm.role in ('owner','editor') and not (p.settings ? 'memoryShare'))
);
-- Link management must not inherit the new viewer read privilege.
drop policy if exists manage_link on public.portfolio_links;
drop policy if exists family_link_write on public.portfolio_links;
create policy family_link_write on public.portfolio_links for all to authenticated using (
  exists(select 1 from public.portfolios p join public.students s on s.id=p.student_id
    join public.family_members fm using(family_id) where p.id=portfolio_links.portfolio_id
      and s.archived_at is null and fm.user_id=(select auth.uid()) and fm.status='active'
      and fm.role in ('owner','editor'))
) with check (
  exists(select 1 from public.portfolios p join public.students s on s.id=p.student_id
    join public.family_members fm using(family_id) where p.id=portfolio_links.portfolio_id
      and s.archived_at is null and fm.user_id=(select auth.uid()) and fm.status='active'
      and fm.role in ('owner','editor'))
);
-- Editors may update a published family memory; unpublished drafts remain private to the author.
drop policy if exists family_editor_edit_memory on public.moments;
create policy family_editor_edit_memory on public.moments for update to authenticated using (
  (status='published' or created_by=(select auth.uid())) and exists (
    select 1 from public.students s join public.family_members fm using(family_id)
    where s.id=moments.student_id and s.archived_at is null and fm.user_id=(select auth.uid())
      and fm.status='active' and fm.role in ('owner','editor'))
) with check (
  (status='published' or created_by=(select auth.uid())) and exists (
    select 1 from public.students s join public.family_members fm using(family_id)
    where s.id=moments.student_id and s.archived_at is null and fm.user_id=(select auth.uid())
      and fm.status='active' and fm.role in ('owner','editor'))
);
-- Preserve any later reservation/size/quota fixes: modify only the known author predicate.
do $$
declare def text;
begin
  select pg_get_functiondef('public.reserve_asset(uuid,uuid,text,bigint)'::regprocedure) into def;
  if position('m.created_by=auth.uid() and fm.user_id=auth.uid()' in def)>0 then
    execute replace(def, 'm.created_by=auth.uid() and fm.user_id=auth.uid()',
      '(m.created_by=auth.uid() or m.status=''published'') and fm.user_id=auth.uid()');
  end if;
end $$;
create or replace function private.remove_memory_asset(mid uuid, aid uuid)
returns void language plpgsql security definer set search_path='' as $$
declare key text;
begin
  if auth.uid() is null then raise insufficient_privilege; end if;
  perform 1 from public.moments m join public.students s on s.id=m.student_id
    join public.family_members fm using(family_id)
    where m.id=mid and s.archived_at is null and fm.user_id=auth.uid() and fm.status='active'
      and fm.role in ('owner','editor') and (m.status='published' or m.created_by=auth.uid())
    for update of m;
  if not found then raise insufficient_privilege; end if;
  select a.storage_key into key from public.assets a where a.id=aid and a.moment_id=mid for update;
  if not found then return; end if;
  -- Old snapshots might still contain the deleted photo; close them before removing it.
  delete from public.portfolio_links l using public.portfolios p
    where l.portfolio_id=p.id and p.settings->'ids' ? mid::text;
  delete from public.published_portfolios p using public.portfolios b
    where p.id=b.id and b.settings->'ids' ? mid::text;
  insert into public.erasure_queue(storage_key) values(key) on conflict do nothing;
  delete from public.assets a where a.id=aid and a.moment_id=mid;
end $$;
revoke all on function private.remove_memory_asset(uuid,uuid) from public,anon,authenticated;
grant usage on schema private to authenticated;
grant execute on function private.remove_memory_asset(uuid,uuid) to authenticated;
create or replace function public.remove_memory_asset(mid uuid, aid uuid)
returns void language sql security invoker set search_path='' as $$
  select private.remove_memory_asset(mid,aid);
$$;
revoke all on function public.remove_memory_asset(uuid,uuid) from public,anon,authenticated;
grant execute on function public.remove_memory_asset(uuid,uuid) to authenticated;
commit;
