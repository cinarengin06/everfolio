begin;
create function public.replace_memory_photo(mid uuid, original uuid, replacement uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 if original=replacement or auth.uid() is null then raise insufficient_privilege; end if;
 perform 1 from public.moments m
 join public.students s on s.id=m.student_id
 join public.family_members fm on fm.family_id=s.family_id
 where m.id=mid and s.archived_at is null and fm.user_id=auth.uid()
 and fm.status='active' and fm.role in ('owner','editor') and (m.status='published' or m.created_by=auth.uid())
 for update of m;
 if not found then raise insufficient_privilege; end if;
 perform 1 from public.assets where id=replacement and moment_id=mid
 and created_by=auth.uid() and status='ready' and mime='image/jpeg' for update;
 if not found then raise insufficient_privilege; end if;
 delete from public.assets where id=original and moment_id=mid and status='ready' and mime like 'image/%';
end $$;
revoke all on function public.replace_memory_photo(uuid,uuid,uuid) from public,anon;
grant execute on function public.replace_memory_photo(uuid,uuid,uuid) to authenticated;
commit;
