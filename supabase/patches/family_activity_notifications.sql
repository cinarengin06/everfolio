begin;

-- Relationship is display metadata only; existing owner/editor/viewer RLS remains authoritative.
-- pg_net queues the HTTP request until the enclosing transaction commits.
create extension if not exists pg_net with schema extensions;

alter table public.activity_inbox
  add column if not exists actor_relationship text,
  add column if not exists category text;

create or replace function private.record_activity()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid();
 actor_relation text;
 family uuid;
 activity_kind text;
 message text;
 noun text;
 recipient record;
 device record;
begin
 if actor is null then return new; end if;

 if tg_table_name='portfolio_votes' then
   if tg_op='UPDATE' then
     if old.value is not distinct from new.value then return new; end if;
   end if;
   insert into public.activity_inbox(recipient,kind,portfolio_id)
   select owner_id,case when new.value=1 then 'like' else 'dislike' end,new.portfolio_id
   from public.portfolios where id=new.portfolio_id and owner_id<>actor;
   return new;
 end if;

 if new.status <> 'published' then return new; end if;
 if tg_op='INSERT' then
   activity_kind:='memory';
 elsif old.status is distinct from new.status then
   activity_kind:='memory';
 elsif row(old.title,old.description,old.event_date,old.category,old.grade,old.school_year,old.tags,old.link)
         is distinct from
       row(new.title,new.description,new.event_date,new.category,new.grade,new.school_year,new.tags,new.link) then
   activity_kind:='edit';
 else
   -- Upload status, automatic analysis and repeated identical writes are not family actions.
   return new;
 end if;

 select s.family_id into family from public.students s
 join public.family_members m on m.family_id=s.family_id
 where s.id=new.student_id and s.archived_at is null
   and m.user_id=actor and m.status='active' and m.role in ('owner','editor');
 if not found then return new; end if;
 select case when u.raw_user_meta_data->>'family_relationship' in ('father','mother','child')
             then u.raw_user_meta_data->>'family_relationship' else null end
 into actor_relation from auth.users u where id=actor;

 noun:=case new.category when 'project' then 'proje' when 'certificate' then 'sertifika'
       when 'achievement' then 'başarı' when 'activity' then 'etkinlik' else 'anı' end;
 message:=case actor_relation when 'father' then 'Babası' when 'mother' then 'Annesi'
          when 'child' then 'Çocuk' else 'Bir aile üyesi' end
          || case when activity_kind='memory' then ' yeni bir '||noun||' ekledi.'
                  else ' bir '||noun||' kaydını güncelledi.' end;

 for recipient in
   select m.user_id from public.family_members m
   where m.family_id=family and m.status='active' and m.user_id<>actor
   and (activity_kind<>'memory' or not exists(
     select 1 from public.activity_inbox n
     where n.recipient=m.user_id and n.moment_id=new.id and n.kind='memory'
   ))
 loop
   insert into public.activity_inbox(recipient,kind,moment_id,actor_relationship,category)
   values(recipient.user_id,activity_kind,new.id,actor_relation,new.category);

   -- A device may have stale registrations after account switches. Only its latest
   -- owner receives the message; never send to a device currently registered by the actor.
   for device in
     select latest.expo_push_token from (
       select distinct on (d.expo_push_token) d.user_id,d.expo_push_token,d.updated_at
       from public.push_devices d
       where d.platform in ('ios','android')
       order by d.expo_push_token,d.updated_at desc,d.id desc
     ) latest
     where latest.user_id=recipient.user_id and latest.updated_at>now()-interval '90 days'
   loop
     begin
       perform net.http_post(
         url:='https://exp.host/--/api/v2/push/send',
         headers:='{"Content-Type":"application/json","Accept":"application/json"}'::jsonb,
         body:=jsonb_build_object('to',device.expo_push_token,'title','Everfolio',
           'body',message,'sound','default','channelId','family','priority','high',
           'data',jsonb_build_object('momentId',new.id,'studentId',new.student_id))
       );
     exception when others then
       -- Failure to queue a push must not roll back a successful memory save.
       raise warning 'Everfolio family push enqueue failed (SQLSTATE %)', SQLSTATE;
     end;
   end loop;
 end loop;
 return new;
end $$;

revoke all on function private.record_activity() from public,anon,authenticated;
drop trigger if exists memory_activity on public.moments;
create trigger memory_activity
after insert or update of title,description,status,event_date,category,grade,school_year,tags,link
on public.moments for each row execute function private.record_activity();

commit;
