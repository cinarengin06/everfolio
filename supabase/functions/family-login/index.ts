import { createClient } from "npm:@supabase/supabase-js@2";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization,apikey,x-client-info,content-type",
  "Cache-Control": "no-store",
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  const deny = () =>
    Response.json({ error: "invalid_invitation" }, { status: 403, headers });
  if (req.method !== "POST") return deny();
  const url = Deno.env.get("SUPABASE_URL")!;
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient(
    url,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    options,
  );
  let userId: string | undefined;
  let reservation: string | undefined;
  try {
    const { pin } = await req.json();
    if (typeof pin !== "string" || !/^\d{6}$/.test(pin)) return deny();
    const address =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
      "unknown";
    const { data: ticket } = await admin
      .rpc("reserve_family_code", { pin, address })
      .throwOnError();
    if (!ticket) return deny();
    reservation = ticket;
    const email = crypto.randomUUID() + "@guest.everfolio.invalid",
      password = crypto.randomUUID() + crypto.randomUUID();
    const {
      data: { user },
    } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { family_guest: true },
    });
    if (!user) throw Error();
    userId = user.id;
    const auth = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, options);
    const {
      data: { session },
    } = await auth.auth.signInWithPassword({ email, password });
    if (!session) throw Error();
    await admin
      .rpc("activate_family_code", { ticket, actor: user.id })
      .throwOnError();
    return Response.json(
      {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      },
      { headers },
    );
  } catch {
    if (reservation)
      await admin
        .from("invitations")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", reservation)
        .is("accepted_by", null);
    if (userId) await admin.auth.admin.deleteUser(userId);
    return deny();
  }
});
