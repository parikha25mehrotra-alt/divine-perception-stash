import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_COST_SETTINGS,
  planDeductions,
  type CostSettings,
  type DesignRow,
  type MaterialRow,
} from "./inventory-store";

const db = supabase as unknown as { from: (t: string) => any };

export type ChannelRow = {
  id: string;
  name: string;
  kind: string;
  active: boolean;
  api_mode: string;
  display_cap: number;
  notes: string;
};

export type ListingRow = {
  id: string;
  channel_id: string;
  design_id: number | null;
  design_name: string;
  product_type: string;
  size: string;
  sku: string;
  listed_qty: number;
  active: boolean;
};

export type TaskRow = {
  id: string;
  channel_id: string;
  listing_id: string | null;
  sku: string;
  design_name: string;
  product_type: string;
  size: string;
  from_qty: number;
  to_qty: number;
  reason: string;
  status: string;
  created_at: string;
  done_at: string | null;
};

/* ── Queries ─────────────────────────────────────────────────────────────── */

export function useChannels() {
  return useQuery({
    queryKey: ["channels"],
    queryFn: async (): Promise<ChannelRow[]> => {
      const { data, error } = await db.from("channels").select("*").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useListings() {
  return useQuery({
    queryKey: ["listings"],
    queryFn: async (): Promise<ListingRow[]> => {
      const { data, error } = await db.from("listings").select("*").order("design_name");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useStockTasks() {
  return useQuery({
    queryKey: ["stock_tasks"],
    queryFn: async (): Promise<TaskRow[]> => {
      const { data, error } = await db
        .from("stock_tasks")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/* ── Mutations ───────────────────────────────────────────────────────────── */

export function useUpdateChannel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<ChannelRow> }) => {
      const { error } = await db.from("channels").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["channels"] }),
  });
}

export function useUpsertListings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rows: Partial<ListingRow>[]) => {
      const { error } = await db
        .from("listings")
        .upsert(rows, { onConflict: "channel_id,design_id,product_type,size" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["listings"] }),
  });
}

export function useUpdateListing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<ListingRow> }) => {
      const { error } = await db.from("listings").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["listings"] }),
  });
}

export function useDeleteListing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from("listings").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["listings"] }),
  });
}

export function useCreateTasks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rows: Partial<TaskRow>[]) => {
      if (!rows.length) return;
      const { error } = await db.from("stock_tasks").insert(rows);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["stock_tasks"] }),
  });
}

/** Mark a to-do done and record that the channel now shows the new number. */
export function useCompleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (task: TaskRow) => {
      if (task.listing_id) {
        const { error } = await db
          .from("listings")
          .update({ listed_qty: task.to_qty })
          .eq("id", task.listing_id);
        if (error) throw error;
      }
      const { error } = await db
        .from("stock_tasks")
        .update({ status: "done", done_at: new Date().toISOString() })
        .eq("id", task.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stock_tasks"] });
      qc.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

/* ── The promise engine ──────────────────────────────────────────────────── */

export type Target = {
  listing: ListingRow;
  target: number;
  limitedBy: string | null;
};

/**
 * Works out how many pieces every live listing may honestly promise.
 *
 * All listings draw from ONE shared pool of raw material, so we hand out
 * pieces one at a time, always to the listing that has the fewest so far,
 * and only if the whole recipe for that piece still fits in stock. That keeps
 * every size visible for as long as possible instead of letting one big size
 * eat the fabric, and it never promises more in total than you can actually make.
 */
export function allocateTargets(
  listings: ListingRow[],
  channels: ChannelRow[],
  designs: DesignRow[],
  materials: MaterialRow[],
  cost: CostSettings = DEFAULT_COST_SETTINGS,
): Target[] {
  const pool = new Map<number, number>(materials.map((m) => [m.id, Number(m.quantity)]));
  const capOf = (channelId: string) =>
    Math.max(0, Number(channels.find((c) => c.id === channelId)?.display_cap ?? 0));
  const channelLive = (channelId: string) => channels.find((c) => c.id === channelId)?.active === true;

  const live = listings.filter(
    (l) => l.active && channelLive(l.channel_id) && designs.some((d) => d.id === l.design_id && d.active),
  );

  const state = new Map<string, { qty: number; blocked: boolean; limitedBy: string | null }>(
    live.map((l) => [l.id, { qty: 0, blocked: false, limitedBy: null }]),
  );

  const recipe = new Map<string, { materialId: number; amount: number; label: string }[]>();
  for (const l of live) {
    const design = designs.find((d) => d.id === l.design_id)!;
    recipe.set(
      l.id,
      planDeductions(l.product_type === "brief" ? "brief" : "bra", l.size, 1, design, materials, cost),
    );
  }

  for (let guard = 0; guard < 20000; guard++) {
    const candidates = live.filter((l) => {
      const s = state.get(l.id)!;
      return !s.blocked && s.qty < capOf(l.channel_id);
    });
    if (!candidates.length) break;
    candidates.sort((a, b) => state.get(a.id)!.qty - state.get(b.id)!.qty);
    const pick = candidates[0]!;
    const lines = recipe.get(pick.id) ?? [];
    const short = lines.find((d) => (pool.get(d.materialId) ?? 0) < d.amount);
    if (short) {
      const s = state.get(pick.id)!;
      s.blocked = true;
      s.limitedBy = materials.find((m) => m.id === short.materialId)?.name ?? short.label;
      continue;
    }
    for (const d of lines) pool.set(d.materialId, (pool.get(d.materialId) ?? 0) - d.amount);
    state.get(pick.id)!.qty += 1;
  }

  return listings.map((l) => {
    const s = state.get(l.id);
    return {
      listing: l,
      target: s ? s.qty : 0,
      limitedBy: s ? s.limitedBy : channelLive(l.channel_id) ? "listing switched off" : "channel switched off",
    };
  });
}

export function pendingChanges(targets: Target[]) {
  return targets.filter((t) => t.target !== t.listing.listed_qty);
}

export function changeReason(t: Target) {
  if (t.target === 0) return t.limitedBy ? `Out of ${t.limitedBy}` : "Nothing buildable";
  if (t.target < t.listing.listed_qty) return t.limitedBy ? `Only ${t.target} left — ${t.limitedBy} is the limit` : "Stock dropped";
  return "More stock available";
}

export function tasksCsv(rows: Target[]) {
  const head = "sku,quantity\n";
  return head + rows.map((t) => `${t.listing.sku || "SKU-MISSING"},${t.target}`).join("\n");
}
