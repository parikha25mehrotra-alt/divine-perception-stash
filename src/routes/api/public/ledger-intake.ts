import { createFileRoute } from "@tanstack/react-router";

// Receives purchases pushed from the Divine Fabric Ledger.
// Only callers holding the shared LEDGER_SYNC_TOKEN secret may read or write.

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
        const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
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
        const { transferSchema, receiveTransfer } = await import("@/lib/ledger-transfer.server");
        const parsed = transferSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) {
          return Response.json({ error: "Body must be a valid add_stock or new material request" }, { status: 400 });
        }
        const result = await receiveTransfer(parsed.data);
        return Response.json(result.json, { status: result.status });
      },
    },
  },
});
