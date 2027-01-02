import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
const db = new PGlite();
const run = (sql) => db.exec(sql);
const rows = async (sql) => (await db.query(sql)).rows;
try {
  await run(`
    create role anon; create role authenticated; create schema auth; create schema private; create schema net;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create table public.students(id uuid primary key, family_id uuid, archived_at timestamptz);
    create table public.family_members(family_id uuid, user_id uuid, status text, role text, primary key(family_id,user_id));
    create table public.moments(id uuid primary key, student_id uuid, status text, title text, description text, event_date text, category text, grade text, school_year text, tags text[], link text, intelligence jsonb);
    create table public.portfolios(id uuid primary key,owner_id uuid);
    create table public.portfolio_votes(portfolio_id uuid,value int);
    create table public.activity_inbox(id uuid primary key default gen_random_uuid(), recipient uuid,kind text,moment_id uuid,portfolio_id uuid);
    create table public.push_devices(id uuid primary key default gen_random_uuid(),user_id uuid,expo_push_token text,platform text,updated_at timestamptz);
    create table net.sent(request_body jsonb);
    create function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb, headers jsonb default '{}'::jsonb, timeout_milliseconds int default 1000)
      returns bigint language plpgsql as $$begin insert into net.sent values(body);return 1;end$$;
    create function private.record_activity() returns trigger language plpgsql as $$begin return new;end$$;
    create trigger vote_activity after insert or update on public.portfolio_votes for each row execute function private.record_activity();
  `);
  // Only substitute the transport extension: exercise the actual production trigger unchanged.
  const sql = readFileSync("supabase/patches/family_activity_notifications.sql", "utf8");
  await run(sql.replace("create extension if not exists pg_net with schema extensions;", ""));
  const uuid = (n) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
  const u = (n) => "'" + uuid(n) + "'";
  await run(`
    insert into auth.users values (${u(1)},'{"family_relationship":"father"}'),(${u(2)},'{"family_relationship":"mother"}'),(${u(3)},'{"family_relationship":"child"}'),(${u(4)},'{}'),(${u(5)},'{}');
    insert into students values (${u(20)},${u(10)},null),(${u(21)},${u(11)},null);
    insert into family_members values (${u(10)},${u(1)},'active','owner'),(${u(10)},${u(2)},'active','editor'),(${u(10)},${u(3)},'active','viewer'),(${u(10)},${u(4)},'revoked','editor'),(${u(11)},${u(5)},'active','owner');
    insert into push_devices(user_id,expo_push_token,platform,updated_at) values
      (${u(1)},'sender','ios',now()),(${u(2)},'mother','ios',now()),(${u(3)},'child','android',now()),
      (${u(4)},'revoked','ios',now()),(${u(5)},'outsider','android',now()),
      (${u(2)},'sender','ios',now()-interval '1 day'),(${u(5)},'mother','ios',now()-interval '1 day');
    set request.jwt.claim.sub='${uuid(1)}';
    insert into moments(id,student_id,status,title,category) values (${u(30)},${u(20)},'published','Project','project');
  `);
  const bodies = () => rows("select request_body->>'to' token,request_body->>'body' message from net.sent order by token");
  assert.deepEqual(await bodies(), [
    { token: "child", message: "Babası yeni bir proje ekledi." },
    { token: "mother", message: "Babası yeni bir proje ekledi." },
  ]);
  assert.deepEqual(await rows("select recipient::text, actor_relationship,category from activity_inbox order by recipient"), [
    { recipient: uuid(2), actor_relationship: "father", category: "project" },
    { recipient: uuid(3), actor_relationship: "father", category: "project" },
  ]);
  await run(`update moments set title=title; update moments set intelligence='{"analysis":true}';`);
  assert.equal((await bodies()).length, 2);
  await run(`set request.jwt.claim.sub='${uuid(2)}'; update moments set title='Updated';`);
  assert.equal((await rows("select count(*)::int count from net.sent where request_body->>'body'='Annesi bir proje kaydını güncelledi.'"))[0].count, 2);
  await run(`set request.jwt.claim.sub='${uuid(1)}';
    insert into moments(id,student_id,status,title,category) values (${u(31)},${u(20)},'draft','Certificate','certificate');
    update moments set status='published' where id=${u(31)};
    update moments set status='draft' where id=${u(31)};
    update moments set status='published' where id=${u(31)};`);
  assert.equal((await bodies()).length, 6);
  await run(`set request.jwt.claim.sub='${uuid(3)}'; update moments set title='Denied viewer';`);
  assert.equal((await bodies()).length, 6);
  await run(`insert into portfolios values (${u(40)},${u(1)});
    insert into portfolio_votes values (${u(40)},1); update portfolio_votes set value=1;`);
  assert.equal((await rows("select count(*)::int count from activity_inbox where kind='like'"))[0].count, 1);
  assert.equal((await bodies()).length, 6);
  assert.deepEqual(await rows("select has_function_privilege('authenticated','private.record_activity()','EXECUTE') as allowed"), [{ allowed: false }]);
  console.log("Family notifications: recipients, roles, no-op edits, draft publication, token reuse and RLS boundaries passed");
} finally { await db.close(); }
