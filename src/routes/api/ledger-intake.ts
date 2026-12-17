import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// Receives purchases from the Divine Fabric Ledger.
// Only callers holding the shared LEDGER_SYNC_TOKEN secret may read or write.
// Amounts are always in stored units: cm² (fabric), cm (elastic/thread), pieces (count).

const addStockSchema = z.object({
  mode: z.literal("add_stock"),
  material_id: z.number().int().positive(),
  amount: z.number().positive(),
  paid_inr: z.number().min(0),
  width_cm: z.number().positive().nullable().optional(),
});

const newMaterialSchema = z.object({
  mode: z.literal("new"),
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

function authError(request: Request): Response | null {
  const expected = process.env["LEDGER_SYNC_TOKEN"];
  if (!expected) return Response.json({ error: "Ledger sync key not configured yet" }, { status: 503 });
  if ((request.headers.get("x-ledger-token") ?? "") !== expected) {
    return Response.json({ error: "Invalid ledger token" }, { status: 401 });
  }
  return null;
}

export const Route = createFileRoute("/api/public/ledger-intake")({
  server: {
    handlers: {
      // List materials so the ledger can offer "add stock to an existing material".
      GET: async ({ request }) => {
        const denied = authError(request);
        if (denied) return denied;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("materials")
          .select("id, name, category, unit, width_cm, quantity, cost_per_unit, supplier_name")
          .order("name");
        if (error) return Response.json({ error: error.message }, { status: 500 });
        return Response.json({ materials: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
      },

      POST: async ({ request }) => {
        const denied = authError(request);
        if (denied) return denied;

        let body: z.infer<typeof bodySchema>;
        try {
          body = bodySchema.parse(await request.json());
        } catch {
          return Response.json({ error: "Body must be a valid add_stock or new material request" }, { status: 400 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        if (body.mode === "add_stock") {
          const { data: m, error } = await supabaseAdmin
            .from("materials")
            .select("id, name, quantity, cost_per_unit, width_cm")
            .eq("id", body.material_id)
            .maybeSingle();
          if (error) return Response.json({ error: error.message }, { status: 500 });
          if (!m) return Response.json({ error: "That stockroom material no longer exists" }, { status: 404 });

          // Same weighted-average cost as the 🛒 Stock button on the Materials page.
          const oldQty = Number(m.quantity);
          const newQty = oldQty + body.amount;
          const costPerUnit =
            body.paid_inr > 0 ? (oldQty * Number(m.cost_per_unit) + body.paid_inr) / newQty : Number(m.cost_per_unit);

          const { error: updateError } = await supabaseAdmin
            .from("materials")
            .update({
              quantity: newQty,
              cost_per_unit: costPerUnit,
              ...(body.width_cm && !m.width_cm ? { width_cm: body.width_cm } : {}),
            })
            .eq("id", m.id);
          if (updateError) return Response.json({ error: updateError.message }, { status: 500 });
          return Response.json({ ok: true, material_id: m.id, name: m.name, quantity: newQty, cost_per_unit: costPerUnit });
        }

        const { data: created, error: insertError } = await supabaseAdmin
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
        if (insertError) return Response.json({ error: insertError.message }, { status: 500 });
        return Response.json({ ok: true, material_id: created.id, name: created.name });
      },
    },
  },
});
