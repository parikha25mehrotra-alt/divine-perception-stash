import { createFileRoute } from "@tanstack/react-router";

import {
  planDeductions,
  normalizeCostSettings,
  recipeSize,
} from "@/lib/deductions";

type IncomingOrder = {
  design?: string;
  product_type?: string;
  size?: string;
  quantity?: number;
  order_id?: string;
  external_id?: string;
  channel?: string;
  notes?: string;
  order_date?: string;
  /** completed (default) | partial (unfinished piece) | returned */
  status?: string;
};

const DESIGN_ALIASES: Record<string, string> = {
  // Confirmed by the owner: Zen Garden pieces use the Sakura fabric recipe.
  "zen garden": "Sakura",
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

export const Route = createFileRoute("/api/public/orders")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders }),
      POST: async ({ request }) => {
        // Only the Rose inventory site (holding the shared gateway key) may post.
        const token = request.headers.get("x-gateway-auth-token") ?? "";
        const expected = process.env["FABRIC_SYNC_TOKEN"];
        if (!expected || token !== expected) {
          return Response.json(
            { error: expected ? "Invalid auth token" : "Sync key not configured yet" },
            { status: expected ? 401 : 503, headers: corsHeaders },
          );
        }

        let body: { orders?: IncomingOrder[] } & IncomingOrder;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Body must be JSON" }, { status: 400, headers: corsHeaders });
        }
        const incoming: IncomingOrder[] = Array.isArray(body.orders) ? body.orders : [body];
        if (incoming.length === 0 || incoming.length > 200) {
          return Response.json({ error: "orders must contain 1–200 items" }, { status: 400, headers: corsHeaders });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const [{ data: designs }, { data: materials }, { data: settingsRow }] = await Promise.all([
          supabaseAdmin.from("designs").select("id, name, main_fabric_id, inner_fabric_id, closure_fabric_id, band_fabric_id, foldover_elastic_id, band_elastic_id, active"),
          supabaseAdmin.from("materials").select("id, name, category, quantity"),
          supabaseAdmin.from("app_settings").select("value").eq("key", "cost").maybeSingle(),
        ]);
        const cost = normalizeCostSettings(settingsRow?.value);
        const designList = designs ?? [];
        const materialList = materials ?? [];

        const results: Record<string, unknown>[] = [];
        for (const o of incoming) {
          const designName = (o.design ?? "").trim();
          const productType = o.product_type === "bra" || o.product_type === "brief" ? o.product_type : null;
          const size = (o.size ?? "").trim();
          const quantity = Math.floor(Number(o.quantity));
          const externalRef = (o.order_id ?? o.external_id ?? "").toString().slice(0, 200) || null;
          const status = ["completed", "partial", "returned"].includes((o.status ?? "").toLowerCase())
            ? (o.status as string).toLowerCase()
            : "completed";

          const fail = (error: string) => {
            results.push({ design: designName, size, quantity, ok: false, error });
          };
          if (!designName || !productType || !size || !Number.isFinite(quantity) || quantity < 1 || quantity > 1000) {
            fail("Each order needs design, product_type (bra|brief), size and quantity (1–1000)");
            continue;
          }

          const resolvedName = DESIGN_ALIASES[designName.toLowerCase()] ?? designName;
          const design = designList.find(
            (d: { name: string }) => d.name.toLowerCase() === resolvedName.toLowerCase(),
          );
          if (!design) {
            fail(`Unknown design "${designName}"`);
            continue;
          }

          if (externalRef) {
            const { data: existing } = await supabaseAdmin
              .from("orders")
              .select("id")
              .eq("external_ref", externalRef)
              .limit(1);
            if ((existing ?? []).length > 0) {
              results.push({ design: designName, size, quantity, ok: true, status: "duplicate_skipped" });
              continue;
            }
          }

          // Returned pieces come back to stock — nothing was consumed.
          // Partial/unfinished pieces already used their materials.
          const deductions = status === "returned" ? [] : planDeductions(productType, size, quantity, design as never, materialList as never, cost);
          const recipeResolved = recipeSize(productType, size);
          const warnings: string[] = [];
          if (productType === "brief" && recipeResolved === size && BRIEF_SIZE_UNKNOWN(size)) {
            warnings.push(`Brief size ${size} has no chart recipe yet — only finishing items were deducted`);
          }
          if (status !== "returned" && !deductions.some((d) => d.label === "Main fabric")) {
            warnings.push("No main fabric deduction matched this size — check the pattern area chart");
          }

          for (const d of deductions) {
            const current = materialList.find((m: { id: number }) => m.id === d.materialId);
            if (!current) continue;
            const next = Math.max(0, Number(current.quantity) - d.amount);
            const { error } = await supabaseAdmin.from("materials").update({ quantity: next }).eq("id", d.materialId);
            if (error) {
              fail(`Stock update failed: ${error.message}`);
              continue;
            }
            current.quantity = next;
          }

          const notes = [o.notes ?? "", "via Rose Inventory Garden", ...warnings].filter(Boolean).join(" · ");
          const { error: insertError } = await supabaseAdmin.from("orders").insert({
            design_id: design.id,
            design_name: design.name,
            product_type: productType,
            size,
            quantity,
            channel: (o.channel ?? "rose").slice(0, 100),
            notes: [o.notes ?? "", "via Rose Inventory Garden", status !== "completed" ? `status: ${status}` : "", ...warnings]
              .filter(Boolean)
              .join(" · "),
            fabric_used: deductions.find((d) => d.label === "Main fabric")?.amount ?? 0,
            external_ref: externalRef,
            status,
          });
          if (insertError) {
            fail(`Order record failed: ${insertError.message}`);
            continue;
          }
          results.push({ design: designName, size, quantity, ok: true, warnings });
        }

        const failed = results.filter((r) => r["ok"] === false).length;
        return Response.json({ ok: failed === 0, results }, { headers: corsHeaders });
      },
    },
  },
});

function BRIEF_SIZE_UNKNOWN(size: string) {
  return !["4", "6", "8", "10", "12", "14", "16", "18", "20", "22", "24"].includes(size);
}
