import { createClient } from "@supabase/supabase-js";
const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const { data } = await db
  .from("erasure_queue")
  .select("storage_key")
  .order("queued_at")
  .limit(100)
  .throwOnError();
for (const row of data) {
  const { error } = await db.storage
    .from("everfolio")
    .remove([row.storage_key]);
  if (error) throw Error("Object deletion pending");
  await db
    .from("erasure_queue")
    .delete()
    .eq("storage_key", row.storage_key)
    .throwOnError();
}
