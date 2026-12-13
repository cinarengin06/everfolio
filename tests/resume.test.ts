import { test } from "node:test";
import assert from "node:assert/strict";
import { resume, chunkSize, type Checkpoint } from "../src/resume";
test("resume from acknowledged chunk and reject untrusted locations", async () => {
  let off = 0,
    broken = true;
  const reads: number[] = [];
  const state: Checkpoint = {};
  const base = "https://example.com";
  const opts = {
    base,
    token: "test",
    key: "demo",
    mime: "video/mp4",
    size: chunkSize + 5,
    state,
    progress: () => {},
    persist: async () => {},
    read: async (a: number, b: number) => {
      reads.push(a);
      return new ArrayBuffer(b - a);
    },
    request: async (_: unknown, init?: RequestInit) => {
      if (init?.method === "POST")
        return new Response(null, {
          status: 201,
          headers: { location: base + "/storage/v1/upload/resumable/demo" },
        });
      if (init?.method === "PATCH") {
        if (off && broken) {
          broken = false;
          throw Error("offline");
        }
        off += (init.body as ArrayBuffer).byteLength;
      }
      return new Response(null, { headers: { "Upload-Offset": String(off) } });
    },
  };
  await assert.rejects(resume(opts), /offline/);
  await resume(opts);
  assert.deepEqual(reads, [0, chunkSize, chunkSize]);
  assert.equal(off, opts.size);
  state.url = "https://invalid.example/upload";
  await assert.rejects(resume(opts), /location/);
});
