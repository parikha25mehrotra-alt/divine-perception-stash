import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";

// Amounts are always in stored units: cm² (fabric), cm (elastic/thread), pieces (count).
// Safe retries: a transfer_key (ledger item id + part number) is receipted in
// app_settings as "ledger_transfer:<key>"; the same key never adds stock twice.

const transferKey = z.string().trim().min(1).max(120).optional();
// A short-lived link to the Ledger's photo of the item; Stock Pop keeps its own copy.
const imageUrl = z.string().url().max(3000).nullable().optional();

export const addStockSchema = z.object({
  mode: z.literal("add_stock"),
  transfer_key: transferKey,
  image_url: imageUrl,
  material_id: z.number().int().positive(),
  amount: z.number().positive(),
  paid_inr: z.number().min(0),
  width_cm: z.number().positive().nullable().optional(),
});

export const newMaterialSchema = z.object({
  mode: z.literal("new"),
  transfer_key: transferKey,
  image_url: imageUrl,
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

export const transferSchema = z.discriminatedUnion("mode", [addStockSchema, newMaterialSchema]);
export type TransferBody = z.infer<typeof transferSchema>;
export type TransferResult = { status: number; json: Record<string, unknown> };

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function applyTransfer(body: TransferBody): Promise<TransferResult> {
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

/** Claim the receipt key, add the stock, record the answer. */
export async function receiveTransfer(body: TransferBody): Promise<TransferResult> {
  const db = await admin();
  const claimKey = body.transfer_key ? `ledger_transfer:${body.transfer_key}` : null;

  if (claimKey) {
    const { error: claimError } = await db
      .from("app_settings")
      .insert({ key: claimKey, value: { state: "pending", at: new Date().toISOString() } });
    if (claimError) {
      if (claimError.code !== "23505") return { status: 500, json: { error: claimError.message } };
      const { data: prior } = await db.from("app_settings").select("value").eq("key", claimKey).maybeSingle();
      const value = (prior?.value ?? {}) as { state?: string; response?: Record<string, unknown> };
      if (value.state === "done" && value.response) {
        return { status: 200, json: { ...value.response, duplicate: true } };
      }
      return {
        status: 409,
        json: {
          error:
            "Stock Pop is still processing this item, or an earlier send stopped halfway. Check the material in Stock Pop before sending again.",
        },
      };
    }
  }

  const result = await applyTransfer(body);

  // Copy the photo too. New materials always get it; existing ones only if they have none yet.
  if (result.status === 200 && body.image_url) {
    const { copyPhotoFromUrl } = await import("@/lib/material-photos.server");
    result.json["photo"] = await copyPhotoFromUrl(
      Number(result.json["material_id"]),
      body.image_url,
      body.mode === "add_stock",
    );
  }

  if (claimKey) {
    if (result.status === 200) {
      await db
        .from("app_settings")
        .update({ value: { state: "done", at: new Date().toISOString(), response: result.json as Json } })
        .eq("key", claimKey);
    } else {
      // Nothing was added, so free the key and let it be tried again.
      await db.from("app_settings").delete().eq("key", claimKey);
    }
  }
  return result;
}
