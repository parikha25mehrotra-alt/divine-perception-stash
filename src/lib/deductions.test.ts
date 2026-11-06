import { describe, expect, it } from "vitest";
import {
  DEFAULT_COST_SETTINGS,
  patternRecipe,
  planDeductions,
  type CostSettings,
  type DesignRef,
  type MaterialRef,
  type PatternRef,
} from "./deductions";

const design: DesignRef = {
  id: 4,
  name: "The New Leaf",
  main_fabric_id: 151,
  inner_fabric_id: 1,
  closure_fabric_id: 186,
  band_fabric_id: 179,
  foldover_elastic_id: 148,
  band_elastic_id: 149,
  thread_material_id: null,
  bra_pattern_id: 1,
  brief_pattern_id: 2,
};

const materials: MaterialRef[] = [
  { id: 151, name: "Leaf Main", category: "main_fabric", quantity: 100000 },
  { id: 1, name: "Inner", category: "inner_fabric", quantity: 100000 },
  { id: 186, name: "Closure", category: "closure_fabric", quantity: 100000 },
  { id: 179, name: "Band", category: "band_fabric", quantity: 100000 },
  { id: 148, name: "Foldover", category: "foldover_elastic", quantity: 100000 },
  { id: 149, name: "Band elastic", category: "band_elastic", quantity: 100000 },
  { id: 148, name: "Pink 1", category: "foldover_elastic", quantity: 100000 },
  { id: 90, name: "Pink 1", category: "thread", quantity: 100000 },
  { id: 25, name: "White 1", category: "thread", quantity: 100000 },
];

const patterns: PatternRef[] = [
  {
    id: 1,
    product_type: "bra",
    area_chart: {
      "36B": { main: 756.87, inner: 756.87, band: 255.54, foldover: 110, band_elastic: 166 },
    },
    hardware: {},
  },
  {
    id: 2,
    product_type: "brief",
    area_chart: {
      "6": { main: 420, inner: 590, band: 875, foldover: 200 },
      "8": { main: 523, inner: 705, band: 1140, foldover: 200 },
    },
    hardware: {},
  },
];

const noWastage: CostSettings = {
  ...DEFAULT_COST_SETTINGS,
  fabricWastagePercent: 0,
  includeHardware: false,
  items: [],
};

function amount(productType: "bra" | "brief", size: string, label: string, cost = noWastage) {
  return planDeductions(productType, size, 1, design, materials, cost, patterns)
    .find((d) => d.label === label)?.amount;
}

describe("latest pattern chart deductions", () => {
  it("uses Indian brief size 2 through chart key 6 with the supplied recipe", () => {
    expect(patternRecipe("brief", "2", design, patterns)?.chartSize).toBe("6");
    expect(amount("brief", "2", "Main fabric")).toBe(420);
    expect(amount("brief", "2", "Inner fabric")).toBe(590);
    expect(amount("brief", "2", "Band fabric")).toBe(875);
    expect(amount("brief", "2", "Foldover elastic")).toBe(200);
  });

  it("uses Indian brief size 4 through chart key 8", () => {
    expect(amount("brief", "4", "Main fabric")).toBe(523);
    expect(amount("brief", "4", "Inner fabric")).toBe(705);
    expect(amount("brief", "4", "Band fabric")).toBe(1140);
  });

  it("uses the saved bra chart values and 200 cm² closure fabric", () => {
    expect(amount("bra", "36B", "Main fabric")).toBe(756.87);
    expect(amount("bra", "36B", "Inner fabric")).toBe(756.87);
    expect(amount("bra", "36B", "Band fabric")).toBe(255.54);
    expect(amount("bra", "36B", "Closure fabric")).toBe(200);
  });

  it("adds the configured 10% wastage to every fabric area, not elastic", () => {
    const cost = { ...noWastage, fabricWastagePercent: 10 };
    expect(amount("brief", "2", "Main fabric", cost)).toBe(462);
    expect(amount("brief", "2", "Inner fabric", cost)).toBe(649);
    expect(amount("brief", "2", "Band fabric", cost)).toBe(962.5);
    expect(amount("brief", "2", "Foldover elastic", cost)).toBe(200);
    expect(amount("bra", "36B", "Closure fabric", cost)).toBe(220);
  });

  it("supports one-third wastage", () => {
    const cost = { ...noWastage, fabricWastagePercent: 100 / 3 };
    expect(amount("brief", "2", "Main fabric", cost)).toBe(560);
  });

  it("uses changed chart values instead of an older fixed map", () => {
    const changed = patterns.map((p) => p.id === 2
      ? { ...p, area_chart: { ...p.area_chart, "6": { ...p.area_chart["6"], main: 999 } } }
      : p);
    const result = planDeductions("brief", "2", 1, design, materials, noWastage, changed);
    expect(result.find((d) => d.label === "Main fabric")?.amount).toBe(999);
  });

  it("matches thread to the elastic colour instead of defaulting to White 1", () => {
    const cost: CostSettings = {
      ...noWastage,
      items: [{ id: "thread", label: "Thread", materialId: 25, amount: 0.5, per: "piece", enabled: true }],
    };
    const result = planDeductions("brief", "2", 1, design, materials, cost, patterns);
    expect(result.find((d) => d.label === "Thread")).toMatchObject({ materialId: 90, amount: 0.5 });
  });

  it("uses a design's explicit thread override", () => {
    const cost: CostSettings = {
      ...noWastage,
      items: [{ id: "thread", label: "Thread", materialId: 90, amount: 0.5, per: "piece", enabled: true }],
    };
    const result = planDeductions("brief", "2", 1, { ...design, thread_material_id: 25 }, materials, cost, patterns);
    expect(result.find((d) => d.label === "Thread")).toMatchObject({ materialId: 25, amount: 0.5 });
  });

  it("does not invent a fabric recipe for a missing chart size", () => {
    expect(patternRecipe("brief", "20", design, patterns)).toBeNull();
    expect(amount("brief", "20", "Main fabric")).toBeUndefined();
  });
});
