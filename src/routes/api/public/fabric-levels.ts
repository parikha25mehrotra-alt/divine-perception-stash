import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

export const Route = createFileRoute("/api/public/fabric-levels")({
  server: {
    handlers: {
      GET: async () => {
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
        const url = process.env["SUPABASE_URL"]!;
        const client = createClient(url, key, {
          auth: { persistSession: false },
          global: {
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
              h.set("apikey", key);
              return fetch(input, { ...init, headers: h });
            },
          },
        });

        const [{ data: designs }, { data: materials }] = await Promise.all([
          client.from("designs").select("name, main_fabric_id, active"),
          client.from("materials").select("id, quantity, category"),
        ]);

        const byId = new Map((materials ?? []).map((m: any) => [m.id, Number(m.quantity)]));
        const levels = (designs ?? [])
          .filter((d: any) => d.active)
          .map((d: any) => ({
            design: d.name as string,
            main_fabric_cm2: Math.round(byId.get(d.main_fabric_id) ?? 0),
          }));

        return Response.json(
          { levels, generated_at: new Date().toISOString() },
          { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } },
        );
      },
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, OPTIONS",
            "Access-Control-Allow-Headers": "*",
          },
        }),
    },
  },
});
