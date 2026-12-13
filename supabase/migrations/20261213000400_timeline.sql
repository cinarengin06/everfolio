grant update(title,description,category,event_date,school_year,grade,tags,link,status) on public.moments to authenticated;
create policy edit_active_moments on public.moments for update to authenticated
using (
 (status='published' or created_by=auth.uid()) and
 student_id in (select s.id from public.students s join public.family_members fm using(family_id)
 where s.archived_at is null and fm.user_id=auth.uid() and fm.status='active' and fm.role in ('owner','editor'))
)
with check (
 (status='published' or created_by=auth.uid()) and
 student_id in (select s.id from public.students s join public.family_members fm using(family_id)
 where s.archived_at is null and fm.user_id=auth.uid() and fm.status='active' and fm.role in ('owner','editor'))
);
