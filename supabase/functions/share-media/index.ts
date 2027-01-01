import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  },
);

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

function reply(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers,
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers });
  }

  if (req.method !== "POST") {
    return reply({ error: "Method not allowed" }, 405);
  }

  try {
    const { token } = await req.json();

    if (
      typeof token !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)
    ) {
      return reply({ error: "Invalid link" }, 400);
    }

    const { data: snapshot, error } = await db.rpc(
      "read_presentation",
      { token },
    );

    if (error || !snapshot) {
      return reply({ error: "Link unavailable" }, 404);
    }

    // Preserve existing legacy presentations.
    if (snapshot.version !== 2) {
      return reply(snapshot);
    }

    const { data: assets, error: mediaError } = await db.rpc(
      "resolve_share_media",
      { token },
    );

    if (mediaError) {
      return reply({ error: "Media unavailable" }, 503);
    }

    const signed = new Map<string, {
      type: string;
      url: string;
    }>();

    for (const asset of assets ?? []) {
      if (asset.ttl < 1) continue;

      const { data, error } = await db.storage
        .from("everfolio")
        .createSignedUrl(asset.storage_key, asset.ttl);

      if (!error && data?.signedUrl) {
        signed.set(asset.asset_id, {
          type: asset.mime,
          url: data.signedUrl,
        });
      }
    }

    const sections = snapshot.sections.map((section: any) => {
      const photos: string[] = [];
      const videos: string[] = [];
      const files: { type: string; url: string }[] = [];

      for (const ref of section.assets ?? []) {
        const asset = signed.get(ref.id);
        if (!asset) continue;

        if (asset.type.startsWith("image/")) {
          photos.push(asset.url);
        } else if (asset.type.startsWith("video/")) {
          videos.push(asset.url);
        } else {
          files.push(asset);
        }
      }

      return {
        title: section.title,
        date: section.date,
        text: section.text,
        photos,
        videos,
        files,
      };
    });

    return reply({
      version: 2,
      title: snapshot.title,
      theme: snapshot.theme,
      theme_music: snapshot.theme_music,
      sections,
    });
  } catch {
    return reply({ error: "Share unavailable" }, 500);
  }
});
