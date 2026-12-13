// Trusted host only. Run once per scheduled batch, never in the Expo client.
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const bucket = db.storage.from("everfolio");
async function inspect(row) {
  const { data, error } = await bucket.download(row.storage_key);
  if (error) throw error;
  if (data.size !== row.bytes) return "rejected";
  const dir = await mkdtemp(join(tmpdir(), "ever-"));
  try {
    const path = join(dir, "sample");
    await writeFile(path, new Uint8Array(await data.arrayBuffer()), {
      mode: 0o600,
    });
    const type = spawnSync("file", ["-b", "--mime-type", path], {
      encoding: "utf8",
      timeout: 15000,
    });
    if (type.status !== 0) throw Error("MIME check unavailable");
    if (type.stdout.trim() !== row.mime) return "rejected";
    const scan = spawnSync(
      "clamscan",
      [
        "--no-summary",
        "--alert-exceeds-max=yes",
        "--alert-encrypted=yes",
        "--max-filesize=110M",
        "--max-scansize=300M",
        path,
      ],
      { timeout: 180000 },
    );
    if (scan.status === 1) return "rejected";
    if (scan.status !== 0 || scan.stderr.length)
      throw Error("Scan unavailable");
    return "ready";
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
const { data } = await db
  .from("assets")
  .select("*")
  .eq("status", "quarantine")
  .order("expires_at")
  .limit(20)
  .throwOnError();
for (const row of data) {
  try {
    const status = await inspect(row);
    await db
      .from("assets")
      .update({ status })
      .eq("id", row.id)
      .eq("status", "quarantine")
      .eq("storage_key", row.storage_key)
      .throwOnError();
    if (status === "rejected") {
      const { error } = await bucket.remove([row.storage_key]);
      if (error) throw error;
    }
  } catch {
    console.error("Attachment processing failed");
    process.exitCode = 1;
  }
}
