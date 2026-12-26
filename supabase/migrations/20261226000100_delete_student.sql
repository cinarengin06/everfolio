begin;

-- Permanently erase one child and all child-owned content.
-- Asset row deletion invokes queue_original(), which queues the private
-- Storage object for the existing asynchronous erasure worker.
create or replace function public.delete_student(target_student uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_family uuid;
begin
  select s.family_id
    into target_family
  from public.students s
  join public.family_members fm on fm.family_id = s.family_id
  where s.id = target_student
    and fm.user_id = auth.uid()
    and fm.status = 'active'
    and fm.role in ('owner', 'editor')
  for update of s;

  if not found then
    raise insufficient_privilege;
  end if;

  -- Moments do not have ON DELETE CASCADE from students, so remove their
  -- assets first. The existing trigger queues each Storage object for erasure.
  delete from public.assets a
  using public.moments m
  where a.moment_id = m.id
    and m.student_id = target_student;

  -- The existing statement trigger removes these memories from every
  -- portfolio snapshot and revokes any public/private share containing them.
  delete from public.moments
  where student_id = target_student;

  -- portfolios.student_id is ON DELETE CASCADE; published portfolios,
  -- votes and links are then removed through their existing foreign keys.
  delete from public.students
  where id = target_student
    and family_id = target_family;
end;
$$;

revoke all on function public.delete_student(uuid) from public, anon;
grant execute on function public.delete_student(uuid) to authenticated;

commit;
