import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const LEDGER_URL = "https://divine-fabric-ledger.lovable.app";
const QUEUE_URL = `${LEDGER_URL}/api/public/stockroom-queue`;

export type LedgerItem = {
  id: string;
  name: string;
  category: string;
  color: string | null;
  supplier: string | null;
  quantity: number;
  unit: string;
  width_cm: number | null;
  length_m: number | null;
  total_cost: number;
  status: string;
  date: string | null;
  invoice_number: string | null;
  last_sent_to: number | null;
  image_url?: string | null;
};

async function callLedger(method: "GET" | "POST", body?: unknown) {
  const token = process.env["LEDGER_SYNC_TOKEN"];
  if (!token) throw new Error("Add the LEDGER_SYNC_TOKEN secret to Stock Pop first.");
  const res = await fetch(QUEUE_URL, {
    method,
    headers: { "content-type": "application/json", "x-ledger-token": token },
    body: body === undefined ? null : JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? "The Ledger doesn't have the inbox link yet — add part 11 A1 to the Ledger and republish it."
        : typeof json["error"] === "string"
          ? json["error"]
          : `The Ledger replied ${res.status}`,
    );
  }
  return json;
}

export const listLedgerInbox = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const json = await callLedger("GET");
    return (json["items"] ?? []) as LedgerItem[];
  });

const partSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("add_stock"),
    material_id: z.number().int().positive(),
    amount: z.number().positive(),
    paid_inr: z.number().min(0),
    width_cm: z.number().positive().nullable(),
  }),
  z.object({
    mode: z.literal("new"),
    name: z.string().trim().min(1).max(150),
    category: z.string().trim().min(1).max(50),
    unit: z.enum(["cm", "cm2", "count"]),
    amount: z.number().min(0),
    paid_inr: z.number().min(0),
    width_cm: z.number().positive().nullable(),
    supplier_name: z.string().max(150),
    is_undyed: z.boolean(),
  }),
]);
export type InboxPart = z.infer<typeof partSchema>;

export const addFromLedger = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        ledger_material_id: z.string().uuid(),
        parts: z.array(partSchema).min(1).max(10),
        image_url: z.string().url().max(3000).nullable().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { receiveTransfer } = await import("@/lib/ledger-transfer.server");
    const sent: { part: number; stockroom_id: number; name: string; mode: "new" | "add_stock" }[] = [];
    let error: string | null = null;

    for (const [i, part] of data.parts.entries()) {
      // Same key the Ledger's own Send button uses, so nothing is ever added twice.
      const r = await receiveTransfer({
        ...part,
        transfer_key: `${data.ledger_material_id}:${i + 1}`,
        image_url: data.image_url ?? null,
      });
      if (r.status !== 200) {
        error = `Part ${i + 1}: ${String(r.json["error"] ?? "failed")}`;
        break;
      }
      sent.push({ part: i + 1, stockroom_id: Number(r.json["material_id"]), name: String(r.json["name"] ?? ""), mode: part.mode });
    }

    let ledgerNote: string | null = null;
    if (sent.length > 0) {
      try {
        await callLedger("POST", { ledger_material_id: data.ledger_material_id, done: error === null, sent });
      } catch (e) {
        ledgerNote = `Stock added, but the Ledger couldn't be marked: ${(e as Error).message}`;
      }
    }
    return { done: error === null, error, sent, ledgerNote };
  });
