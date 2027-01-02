import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const run = (sql) => db.exec(sql);
const rows = async (sql) => (await db.query(sql)).rows;
const deny = (sql) => assert.rejects(run(sql), { code: "42501" });
await run(`create role service_role; create role anon; create role authenticated; create schema auth;
create schema storage;
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint);
create table storage.objects(bucket_id text,name text,metadata jsonb,unique(bucket_id,name));
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant insert,select on storage.objects to authenticated;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$
 select current_setting('request.jwt.claim.sub',true)::uuid $$;
grant usage on schema auth to authenticated;
grant usage on schema public to authenticated,anon;`);
for (const path of [
  "migrations/20261213000100_family.sql",
  "migrations/20261213000200_onboarding.sql",
  "migrations/20261213000300_capture.sql",
  "migrations/20261213000400_timeline.sql",
  "migrations/20261213000500_intelligence.sql",
  "migrations/20270102101500_asset_previews.sql",
  "seed.sql",
])
  await run(readFileSync("supabase/" + path, "utf8"));
const login = (n) =>
  run(
    "reset role; set role authenticated; set request.jwt.claim.sub='10000000-0000-4000-8000-00000000000" +
      n +
      "'",
  );
const add = (n) =>
  "insert into students(family_id,display_name) values ('20000000-0000-4000-8000-00000000000" +
  n +
  "','Test')";
await run("set role anon");
await deny("select * from students");
await deny("select create_family('Forbidden')");
for (const n of [1, 2]) {
  await login(n);
  assert.deepEqual(await rows("select display_name from students"), [
    { display_name: "Demo " + n },
  ]);
  assert.deepEqual(await rows("select name from families"), [
    { name: "Demo " + n },
  ]);
  await deny(add(3 - n));
  assert.deepEqual(
    await rows(
      "update students set display_name='X' where display_name='Demo " +
        (3 - n) +
        "' returning id",
    ),
    [],
  );
}
await login(3);
assert.equal((await rows("select * from students")).length, 1);
await deny(add(1));
await deny("update family_members set role='owner'");
assert.deepEqual(
  await rows("update students set display_name='X' returning id"),
  [],
);
await login(4);
await run(add(1));
await deny(add(2));
await run(
  "reset role; update family_members set status='revoked' where role='editor'",
);
await login(4);
assert.deepEqual(await rows("select * from students"), []);
await deny(add(1));
await login(1);
await run("select create_family('New')");
assert.equal(
  (await rows("select * from family_members where role='owner'")).length,
  2,
);
await run(
  "reset role; update auth.users set email='demo'||right(id::text,1)||'@example.org',email_confirmed_at=now()",
);
await login(1);
const fid = (await rows("select id from families where name='New'"))[0].id;
const invite =
  "select invite_adult('" +
  fid +
  "','Demo2@example.org','Alex','editor') as code";
const issue = async () => (await rows(invite))[0].code;
const join = (token) => "select join_family('" + token + "')";
const cancel =
  "select cancel_access(id) from invitations where revoked_at is null";
const expired = await issue();
await run(
  "reset role; update invitations set expires_at=now()-interval '1 hour'",
);
await login(2);
await deny(join(expired));
await login(1);
await run(cancel);
const cancelled = await issue();
await run(cancel);
const token = await issue();
await login(3);
await deny(join(token));
await deny(invite);
await login(2);
await deny(join(cancelled));
await run(join(token));
await deny(join(token));
await deny(invite);
assert.deepEqual(await rows("select id from invitations"), []);
await run(
  "insert into students(family_id,display_name,school,grade) values ('" +
    fid +
    "','Ada','Demo','6'),('" +
    fid +
    "','Ali',null,null)",
);
await run("update students set archived_at=now() where display_name='Ada'");
const visible =
  "select display_name from students where family_id='" +
  fid +
  "' and archived_at is null";
assert.deepEqual(await rows(visible), [{ display_name: "Ali" }]);
await login(1);
const id = (
  await rows("select id from invitations where used_at is not null")
)[0].id;
await login(2);
await deny("select cancel_access('" + id + "')");
await login(1);
await run(cancel);
await login(2);
assert.deepEqual(await rows(visible), []);
console.log(
  "PASS invitation identity, expiry, cancellation, replay, siblings, archive, revocation",
);
await run("reset role; update families set quota_bytes=10");
await login(1);
const sid = (
  await rows("select id from students where display_name='Demo 1'")
)[0].id;
const mid = "30000000-0000-4000-8000-000000000001";
const aid = "40000000-0000-4000-8000-000000000001";
const reserve = (id = aid, n = 8) =>
  "select reserve_asset('" +
  mid +
  "','" +
  id +
  "','application/pdf'," +
  n +
  ") as k";
const create = (date) =>
  "insert into moments(id,student_id,title,category,event_date,status) values('" +
  mid +
  "','" +
  sid +
  "','Demo','memory','" +
  date +
  "','published')";
await assert.rejects(run(create("2025-02-29")));
await run(create("2025"));
await assert.rejects(run(reserve(aid, 30000001)), /invalid_file/);
const key = async () => (await rows(reserve()))[0].k;
const first = await key();
assert.equal(first, await key());
await assert.rejects(run(reserve(mid)), /quota_exceeded/);
const finish = (k) =>
  "select finish_asset('" + aid + "','" + k + "') as result";
assert.equal((await rows(finish(first)))[0].result, "failed");
const k = await key();
assert.notEqual(first, k);
const put = (name, size = 8) =>
  "insert into storage.objects values('everfolio','" +
  name +
  "',jsonb_build_object('size'," +
  size +
  ",'mimetype','application/pdf'))";
await deny(put(first));
await deny(put(k, 9));
await login(3);
await deny(put(k));
await deny(reserve());
await login(1);
await run(put(k));
assert.equal((await rows(finish(k)))[0].result, "quarantine");
assert.equal(await key(), "");
const objects = "select name from storage.objects";
assert.deepEqual(await rows(objects), []);
await run("reset role; update assets set status='ready'");
await login(3);
assert.deepEqual(await rows(objects), [{ name: k }]);
await login(2);
assert.deepEqual(await rows(objects), []);
assert.deepEqual(await rows("select * from moments"), []);
await deny(reserve());
console.log(
  "PASS partial date, limits, quota, retry, storage policies, quarantine",
);
// Derived cover images share the original asset's family permissions.
const previewId = "40000000-0000-4000-8000-000000000010";
const anotherPreviewId = "40000000-0000-4000-8000-000000000011";
await run(`reset role;
insert into assets(id,moment_id,created_by,storage_key,mime,bytes,status,expires_at)
values
('${previewId}','${mid}','10000000-0000-4000-8000-000000000001','preview-test-1','image/jpeg',8,'ready',now()),
('${anotherPreviewId}','${mid}','10000000-0000-4000-8000-000000000001','preview-test-2','image/jpeg',8,'ready',now())`);
const insertPreview = (id) => `insert into asset_previews(asset_id,jpeg) values('${id}','/9j/AAAA')`;
await login(1);
await run(insertPreview(previewId));
assert.equal((await rows("select * from asset_previews")).length, 1);
await login(3);
assert.equal((await rows("select * from asset_previews")).length, 1);
await deny(insertPreview(anotherPreviewId));
await login(2);
assert.deepEqual(await rows("select * from asset_previews"), []);
await deny(insertPreview(anotherPreviewId));
await run("reset role; set role anon");
await deny("select * from asset_previews");
await run(`reset role; delete from assets where id in ('${previewId}','${anotherPreviewId}')`);
assert.deepEqual(await rows("select * from asset_previews"), []);
await login(2);
console.log("PASS private derived previews, viewer permissions and asset deletion");

const edit = "update moments set title='Updated' returning id";
assert.deepEqual(await rows(edit), []);
await login(3);
assert.deepEqual(await rows(edit), []);
await login(1);
assert.equal((await rows(edit)).length, 1);
await deny("update moments set student_id=student_id");
await run("update moments set status='draft'");
await login(3);
assert.deepEqual(await rows(objects), []);
await login(1);
await run("update moments set status='published'");
await run(
  "reset role; update family_members set status='active' where role='editor' and family_id='20000000-0000-4000-8000-000000000001'",
);
await login(4);
assert.equal((await rows(edit)).length, 1);
await deny("update moments set status='draft'");
await run("update students set archived_at=now()");
assert.deepEqual(await rows(edit), []);
console.log("PASS editing, viewer isolation, archive and draft privacy");
const erase = "select remove_entry('" + mid + "')";
await deny(erase);
await login(2);
await deny(erase);
await login(3);
await deny(erase);
await login(1);
await run(erase);
assert.deepEqual(await rows(objects), []);
assert.deepEqual(await rows("select * from moments"), []);
await deny("select * from erasure_queue");
await run("reset role");
assert.equal((await rows("select * from erasure_queue")).length, 1);
console.log("PASS erasure, queue isolation and revoked object access");
await db.close();
console.log(
  "PASS anonymous, two families, viewer, escalation, editor, revocation, owner RPC",
);

