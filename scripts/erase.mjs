import { createClient } from "@supabase/supabase-js";
const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
if (url !== "https://jjtytanuvutnxboeehin.supabase.co")
  throw Error("Wrong project");
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const { data: accounts } = await db
  .from("account_erasure")
  .select("user_id")
  .order("requested_at")
  .limit(100)
  .throwOnError();
await db
  .from("portfolio_links")
  .delete()
  .lt("expires_at", new Date().toISOString())
  .throwOnError();
let failed = false;
for (let batch = 0; batch < 20; batch++) {
  const { data } = await db
    .from("erasure_queue")
    .select("storage_key")
    .order("queued_at")
    .limit(100)
    .throwOnError();
  if (!data.length) break;
  const keys = data.map((row) => row.storage_key);
  const { error } = await db.storage.from("everfolio").remove(keys);
  if (error) {
    failed = true;
    break;
  }
  await db
    .from("erasure_queue")
    .delete()
    .in("storage_key", keys)
    .throwOnError();
}
for (const { user_id } of accounts) {
  // Storage ownership prevents premature deletion. Retry on the next run.
  const { error } = await db.auth.admin.deleteUser(user_id);
  if (error) failed = true;
}
if (failed) throw Error("Pending erasures will be retried");
