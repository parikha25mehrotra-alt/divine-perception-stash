// Pure deduction planning shared by the app UI and the public order webhook.
// No Supabase or browser imports — safe on the server.
import {
  BRA_FOLDOVER_MAP,
  BRA_BAND_ELASTIC_MAP,
  BRA_HARDWARE,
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
  thread_material_id: number | null;
  bra_pattern_id: number | null;
  brief_pattern_id: number | null;
};

export type PatternChartRow = {
  main?: number;
  inner?: number;
  band?: number;
  foldover?: number;
  band_elastic?: number;
};

export type PatternRef = {
  id: number;
  product_type: "bra" | "brief";
  area_chart: Record<string, PatternChartRow>;
  hardware: Record<string, number>;
};

/** Every bra also uses closure fabric (hooks & eyes panel). */
export const CLOSURE_FABRIC_BRA_CM2 = 200;

export type Deduction = {
  materialId: number;
  amount: number;
  label: string;
  includesWastage?: boolean;
};

export type CostItem = {
  id: string;
  label: string;
  materialId: number | null;
  amount: number;
    per: "piece" | "order" | "set";
  /** Leave this item out when the piece ships inside a set (the set's own packaging replaces it). */
  skipInSet?: boolean;
  enabled: boolean;
};

export type CostSettings = {
  includeHardware: boolean;
  safetyBuffer: number;
  /** Cutting allowance applied to all cm² fabric deductions. */
  fabricWastagePercent: number;
  items: CostItem[];
};

export const DEFAULT_COST_SETTINGS: CostSettings = {
  includeHardware: true,
  safetyBuffer: 5,
  fabricWastagePercent: 10,
  items: [
    { id: "thread", label: "Thread", materialId: 25, amount: 0.5, per: "piece", enabled: true },
    { id: "gold", label: "Gold bag", materialId: 38, amount: 1, per: "piece", enabled: true },
    { id: "label", label: "Fabric label", materialId: 37, amount: 1, per: "piece", enabled: true },
    { id: "outer", label: "Red bag or box", materialId: 39, amount: 1, per: "order", enabled: true },
  ],
};

function wastageSetting(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 10;
}

/** Accepts older saved settings (fixed fields) and turns them into the flexible list. */
export function normalizeCostSettings(v: any): CostSettings {
  if (!v) return DEFAULT_COST_SETTINGS;
  if (Array.isArray(v.items)) {
    return {
      ...DEFAULT_COST_SETTINGS,
      ...v,
      fabricWastagePercent: wastageSetting(v.fabricWastagePercent),
    };
  }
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
    fabricWastagePercent: wastageSetting(v.fabricWastagePercent),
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

export const INDIAN_BRIEF_SIZES = ["2", "4", "6", "8", "10", "12", "14", "16", "18"];

export function recipeSize(productType: "bra" | "brief", size: string) {
  if (productType !== "brief") return size;
  return BRIEF_IN_TO_CHART[size] ?? size;
}

/** The exact saved pattern row used by both the preview and the stock deduction. */
export function patternRecipe(
  productType: "bra" | "brief",
  size: string,
  design: DesignRef,
  patterns: PatternRef[],
) {
  const patternId = productType === "bra" ? design.bra_pattern_id : design.brief_pattern_id;
  const pattern = patterns.find((p) => p.id === patternId && p.product_type === productType);
  const chartSize = recipeSize(productType, size);
  const row = pattern?.area_chart?.[chartSize];
  if (!pattern || !row) return null;
  return { pattern, row, chartSize };
}

export function costItemMaterial(item: CostItem, design: DesignRef | undefined, materials: MaterialRef[]) {
  if (item.id !== "thread" || !design) return item.materialId;
  if (design.thread_material_id) return design.thread_material_id;
  const elasticColour = materials.find((m) => m.id === design.foldover_elastic_id)?.name.trim().toLowerCase();
  return elasticColour
    ? materials.find((m) => m.category === "thread" && m.name.trim().toLowerCase() === elasticColour)?.id ?? null
    : null;
}

export function planDeductions(
  productType: "bra" | "brief",
  size: string,
  quantity: number,
  design: DesignRef,
  materials: MaterialRef[],
  cost: CostSettings = DEFAULT_COST_SETTINGS,
   patterns: PatternRef[] = [],
  options: { inSet?: boolean } = {},
): Deduction[] {
  const out: Deduction[] = [];
  const push = (
    id: number | null | undefined,
    amount: number,
    label: string,
    includesWastage = false,
  ) => {
    if (!id || !amount) return;
    out.push({ materialId: id, amount: amount * quantity, label, includesWastage });
  };
  const area = (amount: number) => {
    const withWastage = amount * (1 + cost.fabricWastagePercent / 100);
    return Math.round(withWastage * 100) / 100;
  };
  const byCategoryName = (category: string, name: string) =>
    materials.find((m) => m.category === category && m.name === name)?.id ?? null;
  const recipe = patternRecipe(productType, size, design, patterns);

  if (productType === "bra") {
    const band = size.match(/\d+/)?.[0] ?? "34";
    const row = recipe?.row;
    push(design.main_fabric_id, area(row?.main ?? 0), "Main fabric", true);
    push(design.inner_fabric_id, area(row?.inner ?? 0), "Inner fabric", true);
    push(design.band_fabric_id, area(row?.band ?? 0), "Band fabric", true);
    push(design.closure_fabric_id, area(CLOSURE_FABRIC_BRA_CM2), "Closure fabric", true);
    push(
      design.foldover_elastic_id,
      row?.foldover ?? BRA_FOLDOVER_MAP[band] ?? 0,
      "Foldover elastic",
    );
    push(
      design.band_elastic_id,
      row?.band_elastic ?? BRA_BAND_ELASTIC_MAP[band] ?? 0,
      "Band elastic",
    );
    if (cost.includeHardware) {
      const hardware = recipe?.pattern.hardware ?? {};
      push(30, hardware["rings"] ?? BRA_HARDWARE.rings, "Rings");
      push(31, hardware["sliders"] ?? BRA_HARDWARE.sliders, "Sliders");
      push(32, hardware["hooks"] ?? BRA_HARDWARE.hooks, "Hooks");
      push(33, hardware["eyes"] ?? BRA_HARDWARE.eyes, "Eyes");
    }
    push(byCategoryName("sticker_bra", size), 1, `Size sticker ${size}`);
  } else {
    const row = recipe?.row;
    push(design.main_fabric_id, area(row?.main ?? 0), "Main fabric", true);
    push(design.inner_fabric_id, area(row?.inner ?? 0), "Inner fabric", true);
    push(design.band_fabric_id, area(row?.band ?? 0), "Band fabric", true);
    push(design.foldover_elastic_id, row?.foldover ?? 0, "Foldover elastic");
    push(byCategoryName("sticker_brief", size), 1, `Size sticker ${size}`);
  }

  // Shared finishing items — driven by your cost settings and design thread.
    // Shared finishing items — all chosen on the Settings page.
  const inSet = !!options.inSet;
  for (const i of cost.items) {
    if (!i.enabled) continue;
    if (i.per === "set") {
      // Set packaging: once per set, counted on the bra only.
      if (!inSet || productType !== "bra") continue;
    } else if (inSet && i.skipInSet) {
      continue; // replaced by the set's own packaging
    } else if (inSet && i.per === "order" && productType === "brief") {
      continue; // order packaging for a set is already counted on the bra
    }
    const materialId = costItemMaterial(i, design, materials);
    if (i.per === "order") {
      if (!materialId || !i.amount) continue;
      out.push({ materialId, amount: i.amount, label: i.label });
    } else {
      push(materialId, i.amount, i.label);
    }
  }
  return out.filter((d) => d.label !== "");
}
