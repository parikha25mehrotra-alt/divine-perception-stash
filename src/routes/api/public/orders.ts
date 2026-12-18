import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  normalizeCostSettings,
  patternRecipe,
  planDeductions,
  type PatternRef,
} from "@/lib/deductions";

const incomingOrderSchema = z.object({
  design: z.string().trim().max(150).optional(),
  product_type: z.string().trim().max(20).optional(),
  size: z.string().trim().max(20).optional(),
  quantity: z.coerce.number().optional(),
  order_id: z.union([z.string(), z.number()]).optional(),
  external_id: z.union([z.string(), z.number()]).optional(),
  channel: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(2000).optional(),
  order_date: z.string().max(50).optional(),
  status: z.enum(["completed", "partial", "returned"]).optional(),
  /** materials (default) | ready (returned stock) | unfinished (already cut) */
  fulfillment: z.enum(["materials", "ready", "unfinished"]).optional(),
  /** Alternative flags for Rose; the named fulfillment mode is preferred. */
  use_ready_made: z.boolean().optional(),
  deduct_materials: z.boolean().optional(),
  /** Piece belongs to a set; also assumed when the order id starts with SET_. */
  in_set: z.boolean().optional(),
});

const bodySchema = incomingOrderSchema.extend({
  orders: z.array(incomingOrderSchema).min(1).max(200).optional(),
});

type IncomingOrder = z.infer<typeof incomingOrderSchema>;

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

        let body: z.infer<typeof bodySchema>;
        try {
          body = bodySchema.parse(await request.json());
        } catch {
          return Response.json({ error: "Body must be valid order JSON (1–200 orders)" }, { status: 400, headers: corsHeaders });
        }
        const incoming: IncomingOrder[] = Array.isArray(body.orders) ? body.orders : [body];

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const [{ data: designs }, { data: materials }, { data: settingsRow }, { data: patterns }] = await Promise.all([
          supabaseAdmin.from("designs").select("id, name, main_fabric_id, inner_fabric_id, closure_fabric_id, band_fabric_id, foldover_elastic_id, band_elastic_id, thread_material_id, bra_pattern_id, brief_pattern_id, active"),
          supabaseAdmin.from("materials").select("id, name, category, quantity"),
          supabaseAdmin.from("app_settings").select("value").eq("key", "cost").maybeSingle(),
          supabaseAdmin.from("patterns").select("id, product_type, area_chart, hardware"),
        ]);
        const cost = normalizeCostSettings(settingsRow?.value);
        const designList = designs ?? [];
        const materialList = materials ?? [];
        const patternList = (patterns ?? []) as unknown as PatternRef[];

        const results: Record<string, unknown>[] = [];
        for (const o of incoming) {
          const designName = (o.design ?? "").trim();
          const productType = o.product_type === "bra" || o.product_type === "brief" ? o.product_type : null;
          const size = (o.size ?? "").trim();
          const quantity = Math.floor(Number(o.quantity));
          const externalRef = (o.order_id ?? o.external_id ?? "").toString().slice(0, 200) || null;
          const status = o.status ?? "completed";
          const fulfillment = o.fulfillment ?? (o.use_ready_made ? "ready" : o.deduct_materials === false ? "unfinished" : "materials");

          try {
            if (!designName || !productType || !size || !Number.isFinite(quantity) || quantity < 1 || quantity > 1000) {
              throw new Error("Each order needs design, product_type (bra|brief), size and quantity (1–1000)");
            }

            const resolvedName = DESIGN_ALIASES[designName.toLowerCase()] ?? designName;
            const design = designList.find((d) => d.name.toLowerCase() === resolvedName.toLowerCase());
            if (!design) throw new Error(`Unknown design "${designName}"`);

            let existing: { id: string; status: string } | null = null;
            if (externalRef) {
              const { data, error } = await supabaseAdmin
                .from("orders")
                .select("id, status")
                .eq("external_ref", externalRef)
                .limit(1);
              if (error) throw error;
              existing = data?.[0] ?? null;
            }

            // A return updates the original order when present, or creates a returned
            // order otherwise; either way its pieces enter ready-made stock once.
            if (status === "returned") {
              const { data: returnedId, error } = await supabaseAdmin.rpc("log_returned_order", {
                p_design_id: design.id,
                p_product_type: productType,
                p_size: size,
                p_quantity: quantity,
                p_channel: (o.channel ?? "rose").slice(0, 100),
                p_notes: [o.notes ?? "", "via Rose Inventory Garden"].filter(Boolean).join(" · "),
                ...(externalRef ? { p_external_ref: externalRef } : {}),
              });
              if (error) throw error;
              results.push({ design: designName, size, quantity, ok: true, status: "returned_to_ready_stock", order_id: returnedId });
              continue;
            }

            if (existing) {
              if (existing.status !== status) {
                const { error } = await supabaseAdmin.from("orders").update({ status }).eq("id", existing.id);
                if (error) throw error;
                results.push({ design: designName, size, quantity, ok: true, status: "status_updated", order_id: existing.id });
              } else {
                results.push({ design: designName, size, quantity, ok: true, status: "duplicate_skipped", order_id: existing.id });
              }
              continue;
            }

            if (fulfillment === "ready") {
              if (status !== "completed") throw new Error("Only completed orders can use ready-made stock");
              const { data: orderId, error } = await supabaseAdmin.rpc("consume_ready_made_stock", {
                p_design_id: design.id,
                p_product_type: productType,
                p_size: size,
                p_quantity: quantity,
                p_channel: (o.channel ?? "rose").slice(0, 100),
                p_notes: [o.notes ?? "", "via Rose Inventory Garden"].filter(Boolean).join(" · "),
              });
              if (error) throw error;
              if (externalRef) {
                const { error } = await supabaseAdmin.from("orders").update({ external_ref: externalRef }).eq("id", orderId);
                if (error) throw error;
              }
              results.push({ design: designName, size, quantity, ok: true, status: "fulfilled_from_ready_stock", order_id: orderId });
              continue;
            }

            const noNewCutting = fulfillment === "unfinished";
            const deductions = noNewCutting
              ? []
                            : planDeductions(productType, size, quantity, design, materialList, cost, patternList, {
                  inSet: o.in_set ?? /^SET_/i.test(externalRef ?? ""),
                });
            if (!noNewCutting && !patternRecipe(productType, size, design, patternList)) {
              throw new Error(`No saved ${productType} chart for size ${size}; sync Patterns before posting this order`);
            }

            // Check everything before updating any material.
            for (const d of deductions) {
              const current = materialList.find((m) => m.id === d.materialId);
              if (!current) throw new Error(`${d.label} is not linked to a stock material`);
              if (Number(current.quantity) < d.amount) throw new Error(`Not enough ${current.name} for ${d.label}`);
            }
            for (const d of deductions) {
              const current = materialList.find((m) => m.id === d.materialId)!;
              const next = Number(current.quantity) - d.amount;
              const { error } = await supabaseAdmin.from("materials").update({ quantity: next }).eq("id", d.materialId);
              if (error) throw new Error(`Stock update failed: ${error.message}`);
              current.quantity = next;
            }

            const { data: inserted, error: insertError } = await supabaseAdmin.from("orders").insert({
              design_id: design.id,
              design_name: design.name,
              product_type: productType,
              size,
              quantity,
              channel: (o.channel ?? "rose").slice(0, 100),
              notes: [o.notes ?? "", "via Rose Inventory Garden", noNewCutting ? "Finished an existing unfinished piece" : ""].filter(Boolean).join(" · "),
              fabric_used: deductions.find((d) => d.label === "Main fabric")?.amount ?? 0,
              external_ref: externalRef,
              status,
            }).select("id").single();
            if (insertError) throw new Error(`Order record failed: ${insertError.message}`);
            results.push({
              design: designName,
              size,
              quantity,
              ok: true,
              status: noNewCutting ? "finished_without_new_deduction" : status,
              order_id: inserted.id,
              deductions: deductions.map((d) => ({ material_id: d.materialId, label: d.label, amount: d.amount })),
              fabric_wastage_percent: cost.fabricWastagePercent,
            });
          } catch (error) {
            results.push({ design: designName, size, quantity, ok: false, error: error instanceof Error ? error.message : String(error) });
          }
        }

        const failed = results.filter((r) => r["ok"] === false).length;
        return Response.json({ ok: failed === 0, results }, { headers: corsHeaders });
      },
    },
  },
});
