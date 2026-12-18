import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";

// Receives purchases from the Divine Fabric Ledger.
// Only callers holding the shared LEDGER_SYNC_TOKEN secret may read or write.
// Amounts are always in stored units: cm² (fabric), cm (elastic/thread), pieces (count).
//
// Safe retries: every send carries a transfer_key (ledger item + part number).
// The first time a key arrives it is recorded in app_settings as
// "ledger_transfer:<key>". If the same key arrives again, nothing is added and
// the first answer is returned with duplicate: true.

const transferKey = z.string().trim().min(1).max(120).optional();

const addStockSchema = z.object({
  mode: z.literal("add_stock"),
  transfer_key: transferKey,
  material_id: z.number().int().positive(),
  amount: z.number().positive(),
  paid_inr: z.number().min(0),
  width_cm: z.number().positive().nullable().optional(),
});

const newMaterialSchema = z.object({
  mode: z.literal("new"),
  transfer_key: transferKey,
  name: z.string().trim().min(1).max(150),
  category: z.string().trim().min(1).max(50),
  unit: z.enum(["cm", "cm2", "count"]),
  amount: z.number().min(0),
  paid_inr: z.number().min(0),
  width_cm: z.number().positive().nullable().optional(),
  supplier_name: z.string().trim().max(150).optional(),
  supplier_phone: z.string().trim().max(30).optional(),
  low_stock_threshold: z.number().min(0).optional(),
  is_undyed: z.boolean().optional(),
});

const bodySchema = z.discriminatedUnion("mode", [addStockSchema, newMaterialSchema]);
type Body = z.infer<typeof bodySchema>;
type Result = { status: number; json: Record<string, unknown> };

function authError(request: Request): Response | null {
  const expected = process.env["LEDGER_SYNC_TOKEN"];
  if (!expected) return Response.json({ error: "Ledger sync key not configured yet" }, { status: 503 });
  if ((request.headers.get("x-ledger-token") ?? "") !== expected) {
    return Response.json({ error: "Invalid ledger token" }, { status: 401 });
  }
  return null;
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function applyTransfer(body: Body): Promise<Result> {
  const db = await admin();

  if (body.mode === "add_stock") {
    const { data: m, error } = await db
      .from("materials")
      .select("id, name, quantity, cost_per_unit, width_cm")
      .eq("id", body.material_id)
      .maybeSingle();
    if (error) return { status: 500, json: { error: error.message } };
    if (!m) return { status: 404, json: { error: "That stockroom material no longer exists" } };

    // Same weighted-average cost as the 🛒 Stock button on the Materials page.
    const oldQty = Number(m.quantity);
    const newQty = oldQty + body.amount;
    const costPerUnit =
      body.paid_inr > 0 ? (oldQty * Number(m.cost_per_unit) + body.paid_inr) / newQty : Number(m.cost_per_unit);

    const { error: updateError } = await db
      .from("materials")
      .update({
        quantity: newQty,
        cost_per_unit: costPerUnit,
        ...(body.width_cm && !m.width_cm ? { width_cm: body.width_cm } : {}),
      })
      .eq("id", m.id);
    if (updateError) return { status: 500, json: { error: updateError.message } };
    return {
      status: 200,
      json: { ok: true, material_id: m.id, name: m.name, quantity: newQty, cost_per_unit: costPerUnit },
    };
  }

  const { data: created, error: insertError } = await db
    .from("materials")
    .insert({
      name: body.name,
      category: body.category,
      unit: body.unit,
      quantity: body.amount,
      cost_per_unit: body.amount > 0 ? body.paid_inr / body.amount : 0,
      width_cm: body.unit === "cm2" ? (body.width_cm ?? null) : null,
      supplier_name: body.supplier_name ?? "",
      supplier_phone: body.supplier_phone ?? "",
      low_stock_threshold: body.low_stock_threshold ?? 0,
      is_undyed: body.is_undyed ?? false,
    })
    .select("id, name")
    .single();
  if (insertError) return { status: 500, json: { error: insertError.message } };
  return { status: 200, json: { ok: true, material_id: created.id, name: created.name } };
}

export const Route = createFileRoute("/api/public/ledger-intake")({
  server: {
    handlers: {
      // List materials so the ledger can offer "add stock to an existing material".
      GET: async ({ request }) => {
        const denied = authError(request);
        if (denied) return denied;
        const db = await admin();
        const { data, error } = await db
          .from("materials")
          .select("id, name, category, unit, width_cm, quantity, cost_per_unit, supplier_name")
          .order("name");
        if (error) return Response.json({ error: error.message }, { status: 500 });
        return Response.json({ materials: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
      },

      POST: async ({ request }) => {
        const denied = authError(request);
        if (denied) return denied;

        let body: Body;
        try {
          body = bodySchema.parse(await request.json());
        } catch {
          return Response.json({ error: "Body must be a valid add_stock or new material request" }, { status: 400 });
        }

        const db = await admin();
        const claimKey = body.transfer_key ? `ledger_transfer:${body.transfer_key}` : null;

        if (claimKey) {
          // Claim the key first. The primary key on app_settings makes a second claim fail.
          const { error: claimError } = await db
            .from("app_settings")
            .insert({ key: claimKey, value: { state: "pending", at: new Date().toISOString() } });
          if (claimError) {
            if (claimError.code !== "23505") return Response.json({ error: claimError.message }, { status: 500 });
            const { data: prior } = await db.from("app_settings").select("value").eq("key", claimKey).maybeSingle();
            const value = (prior?.value ?? {}) as { state?: string; response?: Record<string, unknown> };
            if (value.state === "done" && value.response) {
              return Response.json({ ...value.response, duplicate: true });
            }
            return Response.json(
              {
                error:
                  "Stock Pop is still processing this item, or an earlier send stopped halfway. Check the material in Stock Pop before sending again.",
              },
              { status: 409 },
            );
          }
        }

        const result = await applyTransfer(body);

        if (claimKey) {
          if (result.status === 200) {
            await db
              .from("app_settings")
              .update({ value: { state: "done", at: new Date().toISOString(), response: result.json as Json } })
              .eq("key", claimKey);
          } else {
            // Nothing was added, so free the key and let the ledger try again.
            await db.from("app_settings").delete().eq("key", claimKey);
          }
        }

        return Response.json(result.json, { status: result.status });
      },
    },
  },
});
