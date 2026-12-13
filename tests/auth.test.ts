import test from "node:test";
import assert from "node:assert/strict";
import { authenticate, logout, config } from "../src/auth";
import { createClient } from "@supabase/supabase-js";
const url = "https://abcdefghijklmnopqrst.supabase.co";
const key = "sb_publishable_example123456";
test("public config only", () => {
  assert.ok(config.safeParse({ url, key }).success);
  for (const bad of ["", "sb_secret_example123456", "service_role"])
    assert.ok(!config.safeParse({ url, key: bad }).success);
  assert.ok(!config.safeParse({ url: "http://example.com", key }).success);
});
test("OTP validation, SDK verification and local sign-out with simulated HTTP", async () => {
  const requests: string[] = [];
  const { auth } = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input) => {
        const path = new URL(String(input)).pathname;
        requests.push(path);
        return Response.json(
          path.endsWith("/verify")
            ? {
                access_token: "fake",
                refresh_token: "sample",
                expires_in: 3600,
                token_type: "bearer",
                user: { id: "demo" },
              }
            : {},
        );
      },
    },
  });
  const email = "demo@example.invalid";
  await assert.rejects(authenticate(auth, "bad"));
  await assert.rejects(authenticate(auth, email, "12"));
  assert.equal(requests.length, 0);
  await authenticate(auth, email);
  await authenticate(auth, email, "123456");
  assert.equal((await auth.getSession()).data.session?.user.id, "demo");
  await logout(auth);
  assert.equal((await auth.getSession()).data.session, null);
  assert.deepEqual(requests, [
    "/auth/v1/otp",
    "/auth/v1/verify",
    "/auth/v1/logout",
  ]);
});
