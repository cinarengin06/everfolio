begin;

-- Public publications and private links are snapshots. Revoke them when
-- their source portfolio refers to a deleted memory, preserving its draft.
create function private.remove_memory_from_portfolios(removed text[]) returns void
language plpgsql security definer set search_path='' as $$
declare
 affected uuid[];
begin
 if coalesce(cardinality(removed),0)=0 then return; end if;
 select array_agg(id) into affected from public.portfolios
 where settings->'ids' ?| removed or settings->'edits' ?| removed;

 delete from public.portfolio_links where portfolio_id=any(affected);
 delete from public.published_portfolios where id=any(affected);
 update public.portfolios
 set settings=settings || jsonb_build_object(
  'ids', case when jsonb_typeof(settings->'ids')='array'
    then (settings->'ids')-removed else '[]'::jsonb end,
  'edits', case when jsonb_typeof(settings->'edits')='object'
    then (settings->'edits')-removed else '{}'::jsonb end
 )
 where id=any(affected);
end $$;
revoke all on function private.remove_memory_from_portfolios(text[]) from public,anon,authenticated;

create function private.revoke_shares_after_memory_delete() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 perform private.remove_memory_from_portfolios(array(select id::text from deleted_memories));
 return null;
end $$;
revoke all on function private.revoke_shares_after_memory_delete() from public,anon,authenticated;
create trigger revoke_shares_after_memory_delete
 after delete on public.moments referencing old table as deleted_memories
 for each statement execute function private.revoke_shares_after_memory_delete();

-- Also revoke shares that still reference memories deleted before this migration.
select private.remove_memory_from_portfolios(array(
 select distinct entry.id from public.portfolios p
 cross join lateral jsonb_array_elements_text(
  case when jsonb_typeof(p.settings->'ids')='array' then p.settings->'ids' else '[]'::jsonb end
 ) entry(id)
 where entry.id is not null and not exists(select from public.moments m where m.id::text=entry.id)
));

commit;
