import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_COST_SETTINGS,
  normalizeCostSettings,
  patternRecipe,
  planDeductions,
} from "./deductions";
import type { CostSettings } from "./deductions";
import { BRA_MAIN_MAP, BRIEF_MAP } from "./inventory-data";

export { planDeductions, DEFAULT_COST_SETTINGS, normalizeCostSettings, recipeSize, BRIEF_IN_TO_CHART } from "./deductions";
export type { Deduction, CostItem, CostSettings } from "./deductions";

export type MaterialRow = {
  id: number;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  low_stock_threshold: number;
  supplier_name: string;
  supplier_phone: string;
  cost_per_unit: number;
  is_undyed: boolean;
  width_cm: number | null;
};

export type DesignRow = {
  id: number;
  name: string;
  notes: string;
  main_fabric_id: number | null;
  inner_fabric_id: number | null;
  closure_fabric_id: number | null;
  band_fabric_id: number | null;
  foldover_elastic_id: number | null;
  band_elastic_id: number | null;
  bra_pattern_id: number | null;
  brief_pattern_id: number | null;
  active: boolean;
};

export type PatternChartRow = {
  main?: number;
  inner?: number;
  band?: number;
  foldover?: number;
  band_elastic?: number;
};

export type PatternRow = {
  id: number;
  name: string;
  product_type: "bra" | "brief";
  source_url: string;
  notes: string;
  area_chart: Record<string, PatternChartRow>;
  hardware: Record<string, number>;
  active: boolean;
};

export type OrderRow = {
  id: string;
  created_at: string;
  design_id: number | null;
  design_name: string;
  product_type: string;
  size: string;
  quantity: number;
  channel: string;
  notes: string;
  fabric_used: number;
  status: string;
  external_ref: string | null;
  returned_to_ready_made: boolean;
};

export type ReadyMadeRow = {
  id: number;
  design_id: number;
  design_name: string;
  product_type: "bra" | "brief";
  size: string;
  quantity: number;
  source: string;
  updated_at: string;
};

export type SyncRow = {
  id: string;
  created_at: string;
  direction: string;
  status: string;
  http_status: number | null;
  levels_count: number;
  message: string;
};

const db = supabase as unknown as {
  from: (t: string) => any;
  rpc: (fn: string, args: Record<string, unknown>) => any;
};

/* ── Shelves (categories grouped for navigation) ─────────────────────────── */

export type ShelfId = "fabric" | "elastics" | "hardware" | "threads" | "stickers" | "packaging" | "other";

export const SHELVES: {
  id: ShelfId;
  label: string;
  emoji: string;
  blurb: string;
  categories: string[];
}[] = [
  {
    id: "fabric",
    label: "Fabrics",
    emoji: "🧵",
    blurb: "Main, inner, closure and band fabrics",
    categories: ["main_fabric", "inner_fabric", "closure_fabric", "band_fabric"],
  },
  {
    id: "elastics",
    label: "Elastics",
    emoji: "🎀",
    blurb: "Foldover and band elastics",
    categories: ["foldover_elastic", "band_elastic"],
  },
  {
    id: "hardware",
    label: "Hardware",
    emoji: "⚙️",
    blurb: "Rings, sliders, hooks and eyes",
    categories: ["rings", "sliders", "hooks", "eyes"],
  },
  { id: "threads", label: "Threads", emoji: "🪡", blurb: "Every thread colour", categories: ["thread"] },
  {
    id: "stickers",
    label: "Size stickers",
    emoji: "🏷️",
    blurb: "Bra and brief size labels",
    categories: ["sticker_bra", "sticker_brief"],
  },
  {
    id: "packaging",
    label: "Packaging",
    emoji: "📦",
    blurb: "Bags, boxes and fabric labels",
    categories: ["box", "courier_bag", "packaging_bag", "fabric_label"],
  },
  {
    id: "other",
    label: "Other",
    emoji: "🧩",
    blurb: "Anything else you've added",
    categories: [],
  },
];

export const CATEGORY_LABELS: Record<string, string> = {
  main_fabric: "Main fabric",
  inner_fabric: "Inner fabric",
  closure_fabric: "Closure fabric",
  band_fabric: "Band fabric",
  foldover_elastic: "Foldover elastic",
  band_elastic: "Band elastic",
  rings: "Rings",
  sliders: "Sliders",
  hooks: "Hooks",
  eyes: "Eyes",
  thread: "Thread",
  sticker_bra: "Bra size sticker",
  sticker_brief: "Brief size sticker",
  box: "Box",
  courier_bag: "Courier bag",
  packaging_bag: "Packaging bag",
  fabric_label: "Fabric label",
};

export function categoryLabel(category: string) {
  return (
    CATEGORY_LABELS[category] ??
    category.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())
  );
}

export function shelfOf(category: string): ShelfId {
  const known = SHELVES.find((s) => s.categories.includes(category))?.id;
  if (known) return known;
  if (/fabric|cloth|lace|mesh/i.test(category)) return "fabric";
  if (/elastic|strap|ribbon/i.test(category)) return "elastics";
  if (/thread/i.test(category)) return "threads";
  if (/sticker|label|tag/i.test(category)) return "stickers";
  if (/ring|slider|hook|eye|clasp|hardware/i.test(category)) return "hardware";
  if (/bag|box|pack|courier/i.test(category)) return "packaging";
  return "other";
}

export const UNIT_LABEL: Record<string, string> = { cm: "cm", cm2: "cm²", count: "pcs" };

/* ── Queries ─────────────────────────────────────────────────────────────── */

export function useMaterials() {
  return useQuery({
    queryKey: ["materials"],
    queryFn: async (): Promise<MaterialRow[]> => {
      const { data, error } = await db.from("materials").select("*").order("id");
      if (error) throw error;
      return (data ?? []).map((m: MaterialRow) => ({
        ...m,
        quantity: Number(m.quantity),
        low_stock_threshold: Number(m.low_stock_threshold),
        cost_per_unit: Number(m.cost_per_unit),
        width_cm: m.width_cm == null ? null : Number(m.width_cm),
      }));
    },
  });
}

export function useDesigns() {
  return useQuery({
    queryKey: ["designs"],
    queryFn: async (): Promise<DesignRow[]> => {
      const { data, error } = await db.from("designs").select("*").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useOrders() {
  return useQuery({
    queryKey: ["orders"],
    queryFn: async (): Promise<OrderRow[]> => {
      const { data, error } = await db
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useReadyMadeInventory() {
  return useQuery({
    queryKey: ["ready_made_inventory"],
    queryFn: async (): Promise<ReadyMadeRow[]> => {
      const { data, error } = await db
        .from("ready_made_inventory")
        .select("*")
        .gt("quantity", 0)
        .order("design_name")
        .order("size");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSyncLog() {
  return useQuery({
    queryKey: ["sync_log"],
    queryFn: async (): Promise<SyncRow[]> => {
      const { data, error } = await db
        .from("sync_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/* ── Patterns (bra / brief style library with area charts) ───────────────── */

export function usePatterns() {
  return useQuery({
    queryKey: ["patterns"],
    queryFn: async (): Promise<PatternRow[]> => {
      const { data, error } = await db.from("patterns").select("*").order("id");
      if (error) throw error;
      return (data ?? []) as PatternRow[];
    },
  });
}

export function useCreatePattern() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: Omit<PatternRow, "id">) => {
      const { error } = await db.from("patterns").insert(row);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patterns"] }),
  });
}

export function useUpdatePattern() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: number; patch: Partial<PatternRow> }) => {
      const { error } = await db.from("patterns").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patterns"] }),
  });
}

export function useDeletePattern() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await db.from("patterns").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patterns"] }),
  });
}

/* ── Fabric charts site link (stored in app_settings) ────────────────────── */

export type ChartsSite = { url: string; label: string };

export function useChartsSite() {
  return useQuery({
    queryKey: ["app_settings", "charts_site"],
    queryFn: async (): Promise<ChartsSite> => {
      const { data, error } = await db.from("app_settings").select("value").eq("key", "charts_site").maybeSingle();
      if (error) throw error;
      return { url: "", label: "Fabric charts", ...(data?.value ?? {}) };
    },
  });
}

export function useSaveChartsSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (value: ChartsSite) => {
      const { error } = await db.from("app_settings").upsert({ key: "charts_site", value });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app_settings", "charts_site"] }),
  });
}

export function useCostSettings() {
  return useQuery({
    queryKey: ["app_settings", "cost"],
    queryFn: async (): Promise<CostSettings> => {
      const { data, error } = await db.from("app_settings").select("value").eq("key", "cost").maybeSingle();
      if (error) throw error;
      return normalizeCostSettings(data?.value);
    },
  });
}

export function useSaveCostSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (value: CostSettings) => {
      const { error } = await db.from("app_settings").upsert({ key: "cost", value });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app_settings", "cost"] }),
  });
}

/** Extra per-piece costs (thread, packaging, labels) driven by your settings. */
export function extraCostLines(cost: CostSettings, materials: MaterialRow[]) {
  const unit = (id: number | null) =>
    id ? Number(materials.find((m) => m.id === id)?.cost_per_unit ?? 0) : 0;
  const name = (id: number | null) => materials.find((m) => m.id === id)?.name ?? "—";
  const lines: { label: string; amount: number }[] = [];
  for (const i of cost.items) {
    if (!i.enabled || !i.materialId) continue;
    lines.push({
      label: `${i.label} · ${i.amount} × ${name(i.materialId)}${i.per === "order" ? " (per order)" : ""}`,
      amount: i.amount * unit(i.materialId),
    });
  }
  return lines;
}

/* ── Mutations ───────────────────────────────────────────────────────────── */

export function useUpdateMaterial() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: number; patch: Partial<MaterialRow> }) => {
      const { error } = await db.from("materials").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["materials"] }),
  });
}

export function useCreateMaterial() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: Omit<MaterialRow, "id">) => {
      const { error } = await db.from("materials").insert(row);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["materials"] }),
  });
}

export function useDeleteMaterial() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await db.from("materials").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["materials"] }),
  });
}

export function useUpdateDesign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: number; patch: Partial<DesignRow> }) => {
      const { error } = await db.from("designs").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["designs"] }),
  });
}

export function useCreateDesign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: Partial<DesignRow> & { name: string }) => {
      const { error } = await db.from("designs").insert(row);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["designs"] }),
  });
}

export function useDeleteDesign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await db.from("designs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["designs"] }),
  });
}


export function useRecordOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      design: DesignRow;
      productType: "bra" | "brief";
      size: string;
      quantity: number;
      channel: string;
      notes: string;
      materials: MaterialRow[];
      /** Optional order status; defaults to a completed order. */
      status?: "completed" | "partial" | "returned";
      /** Set false when the materials were already deducted (finishing an unfinished piece). */
      deduct?: boolean;
    }) => {
      const status = input.status ?? "completed";
      const deductions =
        input.deduct === false
          ? []
          : planDeductions(
              input.productType,
              input.size,
              input.quantity,
              input.design,
              input.materials,
            );
      for (const d of deductions) {
        const current = input.materials.find((m) => m.id === d.materialId);
        if (!current) continue;
        const next = Math.max(0, Number(current.quantity) - d.amount);
        const { error } = await db.from("materials").update({ quantity: next }).eq("id", d.materialId);
        if (error) throw error;
      }
      const mainUsed =
        deductions.find((d) => d.label === "Main fabric")?.amount ?? 0;
      const { error } = await db.from("orders").insert({
        design_id: input.design.id,
        design_name: input.design.name,
        product_type: input.productType,
        size: input.size,
        quantity: input.quantity,
        channel: input.channel,
        notes: input.notes,
        fabric_used: mainUsed,
        status,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["materials"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

/** Change an order's status (completed / partial / returned). */
export function useUpdateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Pick<OrderRow, "status" | "notes">> }) => {
      const { error } = await db.from("orders").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
}

/* ── Banner library (stored in app_settings; files in the banner-images bucket) ─ */

export type BannerItem = {
  id: string;
  path: string;
  prompt: string;
  createdAt: string;
  inRotation: boolean;
};

export function useBannerLibrary() {
  return useQuery({
    queryKey: ["app_settings", "banner_library"],
    queryFn: async (): Promise<BannerItem[]> => {
      const { data, error } = await db
        .from("app_settings")
        .select("value")
        .eq("key", "banner_library")
        .maybeSingle();
      if (error) throw error;
      const list = (data?.value as { banners?: BannerItem[] } | null)?.banners;
      return Array.isArray(list) ? list : [];
    },
  });
}

export function useAddBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { blob: Blob; filename: string; prompt: string; contentType: string }) => {
      const path = `user/${Date.now()}-${input.filename.replace(/[^\w.\-]+/g, "_")}`;
      const { error: upErr } = await supabase.storage
        .from("banner-images")
        .upload(path, input.blob, { contentType: input.contentType, upsert: false });
      if (upErr) throw upErr;
      const item: BannerItem = {
        id: crypto.randomUUID(),
        path,
        prompt: input.prompt,
        createdAt: new Date().toISOString(),
        inRotation: true,
      };
      const { data, error } = await db.from("app_settings").select("value").eq("key", "banner_library").maybeSingle();
      if (error) throw error;
      const list = (data?.value as { banners?: BannerItem[] } | null)?.banners ?? [];
      const { error: saveErr } = await db
        .from("app_settings")
        .upsert({ key: "banner_library", value: { banners: [...list, item] } });
      if (saveErr) throw saveErr;
      return item;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app_settings", "banner_library"] }),
  });
}

export function useUpdateBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<BannerItem> }) => {
      const { data, error } = await db.from("app_settings").select("value").eq("key", "banner_library").maybeSingle();
      if (error) throw error;
      const list = ((data?.value as { banners?: BannerItem[] } | null)?.banners ?? []) as BannerItem[];
      const next = list.map((b) => (b.id === id ? { ...b, ...patch } : b));
      const { error: saveErr } = await db
        .from("app_settings")
        .upsert({ key: "banner_library", value: { banners: next } });
      if (saveErr) throw saveErr;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app_settings", "banner_library"] }),
  });
}

export function useDeleteBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await db.from("app_settings").select("value").eq("key", "banner_library").maybeSingle();
      if (error) throw error;
      const list = ((data?.value as { banners?: BannerItem[] } | null)?.banners ?? []) as BannerItem[];
      const item = list.find((b) => b.id === id);
      if (!item) throw new Error("Banner not found");
      const { error: rmErr } = await supabase.storage.from("banner-images").remove([item.path]);
      if (rmErr) console.warn("storage remove failed", rmErr.message);
      const { error: saveErr } = await db
        .from("app_settings")
        .upsert({ key: "banner_library", value: { banners: list.filter((b) => b.id !== id) } });
      if (saveErr) throw saveErr;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app_settings", "banner_library"] }),
  });
}

/** A fresh signed URL for a stored banner (valid one week; re-fetched per session). */
export function useBannerSignedUrl(path: string | null) {
  return useQuery({
    queryKey: ["banner_signed_url", path],
    enabled: !!path,
    staleTime: 1000 * 60 * 60,
    queryFn: async (): Promise<string> => {
      const { data, error } = await supabase.storage.from("banner-images").createSignedUrl(path!, 60 * 60 * 24 * 7);
      if (error || !data?.signedUrl) throw error ?? new Error("Could not open the banner");
      return data.signedUrl;
    },
  });
}

/* ── Derived helpers ─────────────────────────────────────────────────────── */

export function isLow(m: MaterialRow) {
  return Number(m.quantity) <= Number(m.low_stock_threshold);
}

export function stockValue(materials: MaterialRow[]) {
  return materials.reduce((sum, m) => sum + Number(m.quantity) * Number(m.cost_per_unit), 0);
}

export function money(n: number) {
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

/** Sets = 1 bra + 1 brief cut from the same main fabric. */
export function setYield(cm2: number) {
  const small = (BRA_MAIN_MAP["30A"] ?? 540) + (BRIEF_MAP["8"]?.main ?? 420);
  const large = (BRA_MAIN_MAP["48H"] ?? 1700) + (BRIEF_MAP["24"]?.main ?? 880);
  return { maxSets: Math.floor(cm2 / small), minSets: Math.floor(cm2 / large) };
}

/** Ids of every material referenced by any design. */
export function usedMaterialIds(designs: DesignRow[]): Set<number> {
  const ids = new Set<number>();
  for (const d of designs) {
    for (const id of [
      d.main_fabric_id,
      d.inner_fabric_id,
      d.closure_fabric_id,
      d.band_fabric_id,
      d.foldover_elastic_id,
      d.band_elastic_id,
    ]) {
      if (id) ids.add(id);
    }
  }
  return ids;
}

/** Move quantity from an undyed fabric into a dyed (target) material. */
export function useDyeMaterial() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { fromId: number; toId: number; amount: number; materials: MaterialRow[] }) => {
      const from = input.materials.find((m) => m.id === input.fromId);
      const to = input.materials.find((m) => m.id === input.toId);
      if (!from || !to) throw new Error("Material not found");
      if (input.amount <= 0) throw new Error("Amount must be more than zero");
      if (Number(from.quantity) < input.amount) throw new Error("Not enough undyed fabric in stock");
      const { error: e1 } = await db
        .from("materials")
        .update({ quantity: Number(from.quantity) - input.amount })
        .eq("id", input.fromId);
      if (e1) throw e1;
      const { error: e2 } = await db
        .from("materials")
        .update({ quantity: Number(to.quantity) + input.amount })
        .eq("id", input.toId);
      if (e2) throw e2;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["materials"] }),
  });
}

