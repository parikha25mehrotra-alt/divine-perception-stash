import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

import { generateImage, imageSettings } from "@/lib/image-gateway.server";

/** Publishable client (read-only). Only used to confirm the caller has a real session. */
function verifier() {
  return createClient(
    process.env["SUPABASE_URL"]!,
    process.env["SUPABASE_PUBLISHABLE_KEY"]!,
    {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    },
  );
}

async function requireAuth(request: Request): Promise<Response | null> {
  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return new Response("Sign in to create banners", { status: 401 });
  const { error } = await verifier().auth.getUser(token);
  if (error) return new Response("Sign in to create banners", { status: 401 });
  return null;
}

export const Route = createFileRoute("/api/generate-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await requireAuth(request);
        if (auth) return auth;

        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const { prompt, stream = true } = await request.json();
        if (typeof prompt !== "string" || prompt.trim().length < 4 || prompt.length > 1200) {
          return new Response("A banner idea (4–1200 characters) is required", { status: 400 });
        }
        const upstream = await generateImage({ ...imageSettings, apiKey }, prompt.trim(), stream);
        return new Response(upstream.body, {
          status: upstream.status,
          headers: {
            "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
            "Cache-Control": "no-cache",
          },
        });
      },
    },
  },
});
