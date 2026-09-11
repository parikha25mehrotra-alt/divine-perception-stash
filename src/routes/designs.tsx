import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Panel } from "@/components/AppShell";
import {
  DEFAULT_COST_SETTINGS,
  UNIT_LABEL,
  extraCostLines,
  money,
  setYield,
  useCostSettings,
  useCreateDesign,
  useDeleteDesign,
  useDesigns,
  useMaterials,
  useSaveCostSettings,
  useUpdateDesign,
  type CostSettings,
  type DesignRow,
  type MaterialRow,
} from "@/lib/inventory-store";
import {
  BRA_SIZES,
  BRIEF_SIZES,
  calcBraCostBreakdown,
  calcBriefCostBreakdown,
  getDesignYield,
  getFabricTier,
  getSizesAtRisk,
} from "@/lib/inventory-data";
import type { DesignConfig, Material } from "@/lib/inventory-types";

export const Route = createFileRoute("/designs")({
  head: () => ({
    meta: [
      { title: "Designs · Divine Perception 11:11 Stockroom" },
      {
        name: "description",
        content: "Every design, the materials it uses, its cost per piece and how many units it can still make.",
      },
      { property: "og:title", content: "Designs · Divine Perception 11:11 Stockroom" },
      { property: "og:description", content: "Design recipes, costs per size and buildable units." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DesignsPage,
});

export function toLegacy(design: DesignRow): DesignConfig {
  return {
    id: design.id,
    name: design.name,
    notes: design.notes,
    mainFabricId: design.main_fabric_id ?? 0,
    innerFabricId: design.inner_fabric_id ?? 0,
    closureFabricId: design.closure_fabric_id ?? 0,
    bandFabricId: design.band_fabric_id ?? 0,
    foldoverElasticId: design.foldover_elastic_id ?? 0,
    bandElasticId: design.band_elastic_id ?? 0,
    platforms: [],
    active: design.active,
  } as DesignConfig;
}

export function toLegacyMaterials(materials: MaterialRow[]): Material[] {
  return materials.map(
    (m) =>
      ({
        id: m.id,
        name: m.name,
        category: m.category,
        unit: m.unit,
        quantity: Number(m.quantity),
        lowStockThreshold: Number(m.low_stock_threshold),
        supplierName: m.supplier_name,
        supplierPhone: m.supplier_phone,
        costPerUnit: Number(m.cost_per_unit),
      }) as unknown as Material,
  );
}

function DesignsPage() {
  const { data: designs = [] } = useDesigns();
  const { data: materials = [] } = useMaterials();
  const updateDesign = useUpdateDesign();
  const deleteDesign = useDeleteDesign();
  const [openId, setOpenId] = useState<number | null>(null);

  return (
    <AppShell>
      <h1 className="mb-1 font-display text-4xl">Designs</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Tap a design to see its recipe, cost per piece and the sizes at risk.
      </p>

      <CostSettingsPanel materials={materials} />
      <NewDesignForm materials={materials} />



      <div className="grid gap-4 md:grid-cols-2">
        {designs.map((d, i) => {
          const main = materials.find((m) => m.id === d.main_fabric_id);
          const cm2 = Number(main?.quantity ?? 0);
          const y = getDesignYield(cm2);
          const tier = getFabricTier(cm2, 5).tier;
          const open = openId === d.id;
          return (
            <div
              key={d.id}
              style={{ animationDelay: `${i * 40}ms` }}
              className="animate-pop-in rounded-3xl border-4 border-foreground bg-card p-5 shadow-pop"
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-1 size-4 shrink-0 rounded-full border-3 border-foreground ${
                    tier === "critical" ? "bg-destructive" : tier === "brief_low" ? "bg-accent" : "bg-secondary"
                  }`}
                />
                <div className="flex-1">
                  <h2 className="font-display text-2xl leading-tight">{d.name}</h2>
                  <p className="text-xs text-muted-foreground">{d.notes}</p>
                </div>
                <label className="flex items-center gap-1 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={d.active}
                    onChange={(e) => updateDesign.mutate({ id: d.id, patch: { active: e.target.checked } })}
                  />
                  active
                </label>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs font-bold">
                <div className="rounded-xl border-3 border-foreground bg-background py-2">
                  <span className="block text-lg">{cm2.toLocaleString()}</span>cm² main fabric
                </div>
                <div className="rounded-xl border-3 border-foreground bg-background py-2">
                  <span className="block text-lg">
                    {y.minBra}–{y.maxBra}
                  </span>
                  bras
                </div>
                <div className="rounded-xl border-3 border-foreground bg-background py-2">
                  <span className="block text-lg">
                    {y.minBrief}–{y.maxBrief}
                  </span>
                  briefs
                </div>
                <div className="rounded-xl border-3 border-foreground bg-background py-2">
                  <span className="block text-lg">
                    {setYield(cm2).minSets}–{setYield(cm2).maxSets}
                  </span>
                  sets
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => setOpenId(open ? null : d.id)}
                  className="rounded-full border-3 border-foreground bg-secondary px-3 py-1 text-sm font-bold transition-transform hover:-translate-y-0.5"
                >
                  {open ? "Hide details" : "Recipe & costs"}
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Delete design "${d.name}"? This cannot be undone.`)) deleteDesign.mutate(d.id);
                  }}
                  className="rounded-full border-3 border-foreground bg-destructive px-3 py-1 text-sm font-bold text-destructive-foreground transition-transform hover:-translate-y-0.5"
                >
                  Delete
                </button>
              </div>

              {open ? <DesignDetail design={d} materials={materials} fabricCm2={cm2} /> : null}
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}

function DesignDetail({
  design,
  materials,
  fabricCm2,
}: {
  design: DesignRow;
  materials: MaterialRow[];
  fabricCm2: number;
}) {
  const [braSize, setBraSize] = useState("34C");
  const [briefSize, setBriefSize] = useState("12");
  const updateDesign = useUpdateDesign();
  const { data: cost = DEFAULT_COST_SETTINGS } = useCostSettings();
  const legacy = toLegacy(design);
  const legacyMats = toLegacyMaterials(materials);
  const bra = calcBraCostBreakdown(braSize, legacy, legacyMats);
  const brief = calcBriefCostBreakdown(briefSize, legacy, legacyMats);
  const risk = getSizesAtRisk(fabricCm2, cost.safetyBuffer);
  const extras = extraCostLines(cost, materials);
  const extraTotal = extras.reduce((s, l) => s + l.amount, 0);
  const extraRows = extras.map((l) => [l.label, l.amount] as [string, number]);

  const parts: { label: string; key: keyof DesignRow; id: number | null }[] = [
    { label: "Main fabric", key: "main_fabric_id", id: design.main_fabric_id },
    { label: "Inner fabric", key: "inner_fabric_id", id: design.inner_fabric_id },
    { label: "Closure fabric", key: "closure_fabric_id", id: design.closure_fabric_id },
    { label: "Band fabric", key: "band_fabric_id", id: design.band_fabric_id },
    { label: "Foldover elastic", key: "foldover_elastic_id", id: design.foldover_elastic_id },
    { label: "Band elastic", key: "band_elastic_id", id: design.band_elastic_id },
  ];

  return (
    <div className="mt-4 space-y-4 rounded-2xl border-3 border-dashed border-foreground bg-background p-4 text-sm">
      <div>
        <h3 className="mb-2 font-display text-lg">Recipe</h3>
        <p className="mb-2 text-xs text-muted-foreground">Swap any material — changes save straight away.</p>
        <ul className="space-y-2">
          {parts.map((p) => {
            const m = materials.find((x) => x.id === p.id);
            return (
              <li key={p.label} className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:items-center">
                <span className="text-muted-foreground">{p.label}</span>
                <span className="flex items-center gap-2">
                  <select
                    value={p.id ?? ""}
                    onChange={(e) =>
                      updateDesign.mutate({
                        id: design.id,
                        patch: { [p.key]: e.target.value ? Number(e.target.value) : null } as Partial<DesignRow>,
                      })
                    }
                    className="w-full rounded-lg border-3 border-foreground bg-card px-2 py-1"
                  >
                    <option value="">— none —</option>
                    {materials.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                  <span className="whitespace-nowrap text-xs text-muted-foreground">
                    {m ? `${Number(m.quantity).toLocaleString()} ${UNIT_LABEL[m.unit] ?? m.unit}` : "—"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <label className="block space-y-1">
        <span className="text-xs text-muted-foreground">Name</span>
        <input
          defaultValue={design.name}
          onBlur={(e) =>
            e.target.value.trim() &&
            e.target.value !== design.name &&
            updateDesign.mutate({ id: design.id, patch: { name: e.target.value.trim() } })
          }
          className="w-full rounded-lg border-3 border-foreground bg-card px-2 py-1 font-semibold"
        />
      </label>
      <label className="block space-y-1">
        <span className="text-xs text-muted-foreground">Notes</span>
        <input
          defaultValue={design.notes}
          onBlur={(e) =>
            e.target.value !== design.notes &&
            updateDesign.mutate({ id: design.id, patch: { notes: e.target.value } })
          }
          className="w-full rounded-lg border-3 border-foreground bg-card px-2 py-1"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 font-display text-lg">Bra cost</h3>
          <select
            value={braSize}
            onChange={(e) => setBraSize(e.target.value)}
            className="mb-2 w-full rounded-lg border-3 border-foreground bg-card px-2 py-1"
          >
            {BRA_SIZES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <Rows
            rows={[
              [`Main ${bra.mainCm2} cm²`, bra.mainCost],
              [`Inner ${bra.innerCm2} cm²`, bra.innerCost],
              [`Band ${bra.bandCm2} cm²`, bra.bandCost],
              [`Foldover ${bra.foldoverCm} cm`, bra.foldoverCost],
              [`Band elastic ${bra.bandElasticCm} cm`, bra.bandElasticCost],
              ...(cost.includeHardware ? ([["Hardware", bra.hardwareCost]] as [string, number][]) : []),
              ...extraRows,
            ]}
            total={(cost.includeHardware ? bra.total : bra.total - bra.hardwareCost) + extraTotal}
          />
        </div>
        <div>
          <h3 className="mb-2 font-display text-lg">Brief cost</h3>
          <select
            value={briefSize}
            onChange={(e) => setBriefSize(e.target.value)}
            className="mb-2 w-full rounded-lg border-3 border-foreground bg-card px-2 py-1"
          >
            {BRIEF_SIZES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <Rows
            rows={[
              [`Main ${brief.mainCm2} cm²`, brief.mainCost],
              [`Inner ${brief.innerCm2} cm²`, brief.innerCost],
              [`Band ${brief.bandCm2} cm²`, brief.bandCost],
              [`Foldover ${brief.foldoverCm} cm`, brief.foldoverCost],
              ...extraRows,
            ]}
            total={brief.total + extraTotal}
          />
        </div>
      </div>

      <p className="rounded-xl border-3 border-foreground bg-secondary/30 px-3 py-2 text-xs font-semibold">
        A set (1 bra + 1 brief) costs about{" "}
        {money((cost.includeHardware ? bra.total : bra.total - bra.hardwareCost) + brief.total + extraTotal)} —
        packaging counted once for the order.
      </p>


      <div>
        <h3 className="mb-1 font-display text-lg">Sizes at risk</h3>
        <p className="text-xs text-muted-foreground">
          Sizes this fabric can no longer cover for a 5-piece buffer on every channel.
        </p>
        <p className="mt-1 text-xs">
          <strong>Bras:</strong> {risk.bra.length ? risk.bra.join(", ") : "none"}
        </p>
        <p className="text-xs">
          <strong>Briefs:</strong> {risk.brief.length ? risk.brief.join(", ") : "none"}
        </p>
      </div>
    </div>
  );
}

function Rows({ rows, total }: { rows: [string, number][]; total: number }) {
  return (
    <ul className="space-y-1 text-xs">
      {rows.map(([label, val]) => (
        <li key={label} className="flex justify-between">
          <span className="text-muted-foreground">{label}</span>
          <span>{money(val)}</span>
        </li>
      ))}
      <li className="flex justify-between border-t-2 border-foreground pt-1 font-bold">
        <span>Total</span>
        <span>{money(total)}</span>
      </li>
    </ul>
  );
}
