// Pure deduction planning shared by the app UI and the public order webhook.
// No Supabase or browser imports — safe on the server.
import {
  BRA_MAIN_MAP,
  BRA_BAND_MAP,
  BRA_FOLDOVER_MAP,
  BRA_BAND_ELASTIC_MAP,
  BRIEF_MAP,
  BRA_HARDWARE,
  BRA_INNER_FACTOR,
} from "./inventory-data";

export type MaterialRef = {
  id: number;
  name: string;
  category: string;
  quantity: number;
};

export type DesignRef = {
  id: number;
  name: string;
  main_fabric_id: number | null;
  inner_fabric_id: number | null;
  closure_fabric_id: number | null;
  band_fabric_id: number | null;
  foldover_elastic_id: number | null;
  band_elastic_id: number | null;
};

/** Every bra also uses closure fabric (hooks & eyes panel). */
export const CLOSURE_FABRIC_BRA_CM2 = 200;

export type Deduction = { materialId: number; amount: number; label: string };

export type CostItem = {
  id: string;
  label: string;
  materialId: number | null;
  amount: number;
  per: "piece" | "order";
  enabled: boolean;
};

export type CostSettings = {
  includeHardware: boolean;
  safetyBuffer: number;
  items: CostItem[];
};

export const DEFAULT_COST_SETTINGS: CostSettings = {
  includeHardware: true,
  safetyBuffer: 5,
  items: [
    { id: "thread", label: "Thread", materialId: 25, amount: 0.5, per: "piece", enabled: true },
    { id: "gold", label: "Gold bag", materialId: 38, amount: 1, per: "piece", enabled: true },
    { id: "label", label: "Fabric label", materialId: 37, amount: 1, per: "piece", enabled: true },
    { id: "outer", label: "Red bag or box", materialId: 39, amount: 1, per: "order", enabled: true },
  ],
};

/** Accepts older saved settings (fixed fields) and turns them into the flexible list. */
export function normalizeCostSettings(v: any): CostSettings {
  if (!v) return DEFAULT_COST_SETTINGS;
  if (Array.isArray(v.items)) return { ...DEFAULT_COST_SETTINGS, ...v };
  const d = DEFAULT_COST_SETTINGS.items;
  const old = (id: string, inc: string, amt: string, mat: string) => {
    const base = d.find((i) => i.id === id)!;
    return {
      ...base,
      enabled: v[inc] ?? base.enabled,
      amount: v[amt] ?? base.amount,
      materialId: v[mat] ?? base.materialId,
    };
  };
  return {
    includeHardware: v.includeHardware ?? true,
    safetyBuffer: v.safetyBuffer ?? 5,
    items: [
      old("thread", "includeThread", "threadPerPiece", "threadMaterialId"),
      old("gold", "includeGoldBag", "goldBagPerPiece", "goldBagMaterialId"),
      old("label", "includeLabel", "labelPerPiece", "labelMaterialId"),
      old("outer", "includeOuter", "outerPerOrder", "outerMaterialId"),
    ],
  };
}

/** Your size lists use Indian brief numbers; the saved pattern charts use AU sizes. */
export const BRIEF_IN_TO_CHART: Record<string, string> = {
  "2": "6", "4": "8", "6": "10", "8": "12", "10": "14", "12": "16",
  "14": "18", "16": "20", "18": "22", "20": "24",
};

export function recipeSize(productType: "bra" | "brief", size: string) {
  if (productType !== "brief") return size;
  return BRIEF_IN_TO_CHART[size] ?? size;
}

export function planDeductions(
  productType: "bra" | "brief",
  size: string,
  quantity: number,
  design: DesignRef,
  materials: MaterialRef[],
  cost: CostSettings = DEFAULT_COST_SETTINGS,
): Deduction[] {
  const out: Deduction[] = [];
  const push = (id: number | null | undefined, amount: number, label: string) => {
    if (!id || !amount) return;
    out.push({ materialId: id, amount: amount * quantity, label });
  };
  const byCategoryName = (category: string, name: string) =>
    materials.find((m) => m.category === category && m.name === name)?.id ?? null;

  if (productType === "bra") {
    const band = size.match(/\d+/)?.[0] ?? "34";
    const main = BRA_MAIN_MAP[size] ?? 0;
    push(design.main_fabric_id, main, "Main fabric");
    push(design.inner_fabric_id, Math.round(main * BRA_INNER_FACTOR), "Inner fabric");
    push(design.band_fabric_id, BRA_BAND_MAP[size] ?? 0, "Band fabric");
    push(design.closure_fabric_id, CLOSURE_FABRIC_BRA_CM2, "Closure fabric");
    push(design.foldover_elastic_id, BRA_FOLDOVER_MAP[band] ?? 0, "Foldover elastic");
    push(design.band_elastic_id, BRA_BAND_ELASTIC_MAP[band] ?? 0, "Band elastic");
    if (cost.includeHardware) {
      push(30, BRA_HARDWARE.rings, "Rings");
      push(31, BRA_HARDWARE.sliders, "Sliders");
      push(32, BRA_HARDWARE.hooks, "Hooks");
      push(33, BRA_HARDWARE.eyes, "Eyes");
    }
    push(byCategoryName("sticker_bra", size), 1, `Size sticker ${size}`);
  } else {
    const b = BRIEF_MAP[recipeSize("brief", size)];
    if (b) {
      push(design.main_fabric_id, b.main, "Main fabric");
      push(design.inner_fabric_id, b.inner, "Inner fabric");
      push(design.band_fabric_id, b.band, "Band fabric");
      push(design.foldover_elastic_id, b.foldover, "Foldover elastic");
    }
    push(byCategoryName("sticker_brief", size), 1, `Size sticker ${size}`);
  }

  // Shared finishing items — driven by your cost settings. "Per order" items are
  // deducted once per order, no matter how many pieces are in it.
  for (const i of cost.items) {
    if (!i.enabled) continue;
    if (i.per === "order") {
      if (!i.materialId || !i.amount) continue;
      out.push({ materialId: i.materialId, amount: i.amount, label: i.label });
    } else {
      push(i.materialId, i.amount, i.label);
    }
  }
  return out.filter((d) => d.label !== "");
}
