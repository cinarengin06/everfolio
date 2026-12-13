-- Disposable local databases only.
insert into auth.users(id) select ('10000000-0000-4000-8000-00000000000'||n)::uuid from generate_series(1,4) n;
insert into public.families(id,owner_id,name)
select ('20000000-0000-4000-8000-00000000000'||n)::uuid,('10000000-0000-4000-8000-00000000000'||n)::uuid,'Demo '||n from generate_series(1,2) n;
insert into public.family_members(family_id,user_id,role) select id,owner_id,'owner' from public.families where name in ('Demo 1','Demo 2');
insert into public.family_members(family_id,user_id,role) values
('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','viewer'),
('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000004','editor');
insert into public.students(family_id,display_name) select id,name from public.families where name in ('Demo 1','Demo 2');
