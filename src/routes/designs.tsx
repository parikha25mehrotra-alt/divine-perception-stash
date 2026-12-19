import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { fabricMetres } from "@/lib/units";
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
  usePatterns,
  useUpdateDesign,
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

const PART_FIELDS = [
  { key: "main_fabric_id", label: "Main fabric" },
  { key: "inner_fabric_id", label: "Inner fabric" },
  { key: "closure_fabric_id", label: "Closure fabric" },
  { key: "band_fabric_id", label: "Band fabric" },
  { key: "foldover_elastic_id", label: "Foldover elastic" },
  { key: "band_elastic_id", label: "Band elastic" },
] as const;

type PartKey = (typeof PART_FIELDS)[number]["key"];

/** Columns shown in the list view: each one only offers materials of its own type. */
const LIST_PARTS = [
  { key: "closure_fabric_id", label: "Closure fabric", category: "closure_fabric" },
  { key: "band_fabric_id", label: "Band fabric", category: "band_fabric" },
  { key: "foldover_elastic_id", label: "Foldover elastic", category: "foldover_elastic" },
  { key: "band_elastic_id", label: "Band elastic", category: "band_elastic" },
] as const;

function DesignsPage() {
  const { data: designs = [] } = useDesigns();
  const { data: materials = [] } = useMaterials();
  const updateDesign = useUpdateDesign();
  const createDesign = useCreateDesign();
  const deleteDesign = useDeleteDesign();
  const [openId, setOpenId] = useState<number | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [view, setView] = useState<"cards" | "list">("list");

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="mb-1 font-display text-4xl">Designs</h1>
          <p className="text-sm text-muted-foreground">
            Tap a design to see its recipe, cost per piece and the sizes at risk.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border-3 border-foreground bg-background p-1 text-sm font-bold">
            <button onClick={() => setView("list")} className={`rounded-full px-3 py-1 ${view === "list" ? "bg-secondary" : ""}`}>☷ List</button>
            <button onClick={() => setView("cards")} className={`rounded-full px-3 py-1 ${view === "cards" ? "bg-secondary" : ""}`}>▦ Cards</button>
          </div>
          <button
            onClick={() => setAdding((a) => !a)}
            className="rounded-full border-4 border-foreground bg-primary px-4 py-2 font-display text-lg text-primary-foreground shadow-pop transition-transform hover:-translate-y-0.5"
          >
            {adding ? "Cancel" : "+ New design"}
          </button>
        </div>
      </div>

      {adding ? (
        <div className="mb-6">
          <DesignForm
            materials={materials}
            busy={createDesign.isPending}
            onCancel={() => setAdding(false)}
            onSave={(patch) =>
              createDesign.mutate(
                { ...patch, name: patch.name || "New design" },
                {
                  onSuccess: () => {
                    toast.success("Design added");
                    setAdding(false);
                  },
                  onError: (e) => toast.error((e as Error).message),
                },
              )
            }
          />
        </div>
      ) : null}

           {view === "list" ? (
        <div className="overflow-x-auto rounded-3xl border-4 border-foreground bg-card shadow-pop">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="border-b-3 border-foreground font-display">
              <tr>
                <th className="p-3">Design</th>
                {LIST_PARTS.map((p) => (
                  <th key={p.key} className="px-2">{p.label}</th>
                ))}
                <th className="px-2">Active</th>
                <th className="px-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {designs.map((d) => (
                <tr key={d.id} className="border-t-2 border-foreground/20 align-top">
                  <td className="p-3">
                    <strong>{d.name}</strong>
                    <span className="block text-xs text-muted-foreground">{d.notes}</span>
                  </td>
                  {LIST_PARTS.map((p) => {
                    const currentId = d[p.key];
                    const current = materials.find((m) => m.id === currentId);
                    const options = materials
                      .filter((m) => m.category === p.category || m.id === currentId)
                      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
                    const qty = Number(current?.quantity ?? 0);
                    const low = current ? qty <= Number(current.low_stock_threshold) : false;
                    return (
                      <td key={p.key} className="px-2 py-3">
                        <select
                          aria-label={`${d.name} ${p.label}`}
                          value={currentId ?? ""}
                          disabled={updateDesign.isPending}
                          onChange={(e) =>
                            updateDesign.mutate(
                              {
                                id: d.id,
                                patch: { [p.key]: e.target.value ? Number(e.target.value) : null } as Partial<DesignRow>,
                              },
                              {
                                onSuccess: () => toast.success(`${d.name}: ${p.label.toLowerCase()} updated`),
                                onError: (err) => toast.error((err as Error).message),
                              },
                            )
                          }
                          className="w-full max-w-44 rounded-xl border-3 border-foreground bg-background px-2 py-1 text-sm"
                        >
                          <option value="">— none —</option>
                          {options.map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </select>
                        <span className={`mt-1 block text-xs ${low ? "font-bold text-destructive" : "text-muted-foreground"}`}>
                          {current
                            ? `${qty.toLocaleString()} ${UNIT_LABEL[current.unit] ?? current.unit} left${low ? " · low" : ""}`
                            : "not set"}
                        </span>
                      </td>
                    );
                  })}
                  <td className="px-2 py-3">
                    <input
                      aria-label={`${d.name} active`}
                      type="checkbox"
                      checked={d.active}
                      onChange={(e) => updateDesign.mutate({ id: d.id, patch: { active: e.target.checked } })}
                    />
                  </td>
                  <td className="space-x-1 whitespace-nowrap px-2 py-3">
                    <button onClick={() => { setOpenId(d.id); setView("cards"); }} className="rounded-full border-2 border-foreground bg-secondary px-2 py-1 text-xs font-bold">Recipe</button>
                    <button onClick={() => { setEditId(d.id); setView("cards"); }} className="rounded-full border-2 border-foreground bg-accent px-2 py-1 text-xs font-bold">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className={view === "list" ? "hidden" : "grid gap-4 md:grid-cols-2"}>
        {designs.map((d, i) => {
          const main = materials.find((m) => m.id === d.main_fabric_id);
          const cm2 = Number(main?.quantity ?? 0);
          const y = getDesignYield(cm2);
          const tier = getFabricTier(cm2, 5).tier;
          const sets = setYield(cm2);
          const open = openId === d.id;
          const editing = editId === d.id;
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
                  <span className="block text-lg">{fabricMetres(cm2)}</span>                   {cm2.toLocaleString()} cm²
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
                    {sets.minSets}–{sets.maxSets}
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
                  onClick={() => setEditId(editing ? null : d.id)}
                  className="rounded-full border-3 border-foreground bg-accent px-3 py-1 text-sm font-bold transition-transform hover:-translate-y-0.5"
                >
                  {editing ? "Cancel edit" : "Edit"}
                </button>
                <button
                  onClick={() => {
                    if (!confirm(`Delete "${d.name}"? This can't be undone.`)) return;
                    deleteDesign.mutate(d.id, {
                      onSuccess: () => toast.success("Design deleted"),
                      onError: (e) => toast.error((e as Error).message),
                    });
                  }}
                  className="rounded-full border-3 border-foreground bg-destructive px-3 py-1 text-sm font-bold text-destructive-foreground transition-transform hover:-translate-y-0.5"
                >
                  Delete
                </button>
              </div>

              {editing ? (
                <div className="mt-4">
                  <DesignForm
                    design={d}
                    materials={materials}
                    busy={updateDesign.isPending}
                    onCancel={() => setEditId(null)}
                    onSave={(patch) =>
                      updateDesign.mutate(
                        { id: d.id, patch },
                        {
                          onSuccess: () => {
                            toast.success("Design saved");
                            setEditId(null);
                          },
                          onError: (e) => toast.error((e as Error).message),
                        },
                      )
                    }
                  />
                </div>
              ) : null}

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
  const { data: cost = DEFAULT_COST_SETTINGS } = useCostSettings();
  const extras = extraCostLines(cost, materials, design);
  const extrasTotal = extras.reduce((s, l) => s + l.amount, 0);
  const legacy = toLegacy(design);
  const legacyMats = toLegacyMaterials(materials);
  const bra = calcBraCostBreakdown(braSize, legacy, legacyMats);
  const brief = calcBriefCostBreakdown(briefSize, legacy, legacyMats);
  const risk = getSizesAtRisk(fabricCm2, 5);

  const elastic = materials.find((m) => m.id === design.foldover_elastic_id);
  const matchedThread = materials.find((m) => m.category === "thread" && m.name.toLowerCase() === elastic?.name.toLowerCase());
  const parts: { label: string; id: number | null }[] = [
    { label: "Main fabric", id: design.main_fabric_id },
    { label: "Inner fabric", id: design.inner_fabric_id },
    { label: "Closure fabric", id: design.closure_fabric_id },
    { label: "Band fabric", id: design.band_fabric_id },
    { label: "Foldover elastic", id: design.foldover_elastic_id },
    { label: "Band elastic", id: design.band_elastic_id },
    { label: design.thread_material_id ? "Thread (chosen)" : "Thread (matches elastic)", id: design.thread_material_id ?? matchedThread?.id ?? null },
  ];

  return (
    <div className="mt-4 space-y-4 rounded-2xl border-3 border-dashed border-foreground bg-background p-4 text-sm">
      <div>
        <h3 className="mb-2 font-display text-lg">Recipe</h3>
        <ul className="space-y-1">
          {parts.map((p) => {
            const m = materials.find((x) => x.id === p.id);
            return (
              <li key={p.label} className="flex justify-between gap-2">
                <span className="text-muted-foreground">{p.label}</span>
                <span className="font-semibold">
                  {m ? `${m.name} · ${Number(m.quantity).toLocaleString()} ${UNIT_LABEL[m.unit] ?? m.unit}` : "—"}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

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
              ...extras.map((l) => [l.label, l.amount] as [string, number]),
            ]}
            total={(cost.includeHardware ? bra.total : bra.total - bra.hardwareCost) + extrasTotal}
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
              ...extras.map((l) => [l.label, l.amount] as [string, number]),
            ]}
            total={brief.total + extrasTotal}
          />
          <p className="mt-2 text-[11px] text-muted-foreground">
            Thread, bags and labels come from your{" "}
            <span className="font-semibold">Settings</span> page.
          </p>
        </div>
      </div>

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

function DesignForm({
  design,
  materials,
  busy,
  onSave,
  onCancel,
}: {
  design?: DesignRow;
  materials: MaterialRow[];
  busy: boolean;
  onSave: (patch: Partial<DesignRow> & { name: string }) => void;
  onCancel: () => void;
}) {
  const { data: patterns = [] } = usePatterns();
  const [name, setName] = useState(design?.name ?? "");
  const [notes, setNotes] = useState(design?.notes ?? "");
  const [braPatternId, setBraPatternId] = useState<number | null>(design?.bra_pattern_id ?? null);
  const [briefPatternId, setBriefPatternId] = useState<number | null>(design?.brief_pattern_id ?? null);
  const [threadMaterialId, setThreadMaterialId] = useState<number | null>(design?.thread_material_id ?? null);
  const [parts, setParts] = useState<Record<PartKey, number | null>>({
    main_fabric_id: design?.main_fabric_id ?? null,
    inner_fabric_id: design?.inner_fabric_id ?? null,
    closure_fabric_id: design?.closure_fabric_id ?? null,
    band_fabric_id: design?.band_fabric_id ?? null,
    foldover_elastic_id: design?.foldover_elastic_id ?? null,
    band_elastic_id: design?.band_elastic_id ?? null,
  });

  const braPatterns = patterns.filter((p) => p.product_type === "bra");
  const briefPatterns = patterns.filter((p) => p.product_type === "brief");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onSave({
          name: name.trim(),
          notes,
          bra_pattern_id: braPatternId,
          brief_pattern_id: briefPatternId,
          thread_material_id: threadMaterialId,
          ...parts,
        });
      }}
      className="space-y-3 rounded-3xl border-4 border-foreground bg-card p-5 shadow-pop"
    >
      <h3 className="font-display text-2xl">{design ? "Edit design" : "New design"}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border-3 border-foreground bg-background px-3 py-2 font-normal"
          />
        </label>
        <label className="text-sm font-semibold">
          Notes
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full rounded-xl border-3 border-foreground bg-background px-3 py-2 font-normal"
          />
        </label>
        <label className="text-sm font-semibold">
          Bra style (pattern)
          <select
            value={braPatternId ?? ""}
            onChange={(e) => setBraPatternId(e.target.value ? Number(e.target.value) : null)}
            className="mt-1 w-full rounded-xl border-3 border-foreground bg-background px-3 py-2 font-normal"
          >
            <option value="">— Designer Breathable Bra (default) —</option>
            {braPatterns.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Brief style (pattern)
          <select
            value={briefPatternId ?? ""}
            onChange={(e) => setBriefPatternId(e.target.value ? Number(e.target.value) : null)}
            className="mt-1 w-full rounded-xl border-3 border-foreground bg-background px-3 py-2 font-normal"
          >
            <option value="">— Designer Breathable Brief (default) —</option>
            {briefPatterns.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold" htmlFor="design-thread">
          Thread
          <select
            id="design-thread"
            value={threadMaterialId ?? ""}
            onChange={(e) => setThreadMaterialId(e.target.value ? Number(e.target.value) : null)}
            className="mt-1 w-full rounded-xl border-3 border-foreground bg-background px-3 py-2 font-normal"
          >
            <option value="">— Match foldover elastic colour —</option>
            {materials.filter((m) => m.category === "thread").map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <span className="mt-1 block text-xs font-normal text-muted-foreground">Choose only when this design should not use its elastic-colour thread.</span>
        </label>
        {PART_FIELDS.map((f) => (
          <label key={f.key} className="text-sm font-semibold">
            {f.label}
            <select
              value={parts[f.key] ?? ""}
              onChange={(e) =>
                setParts((p) => ({ ...p, [f.key]: e.target.value ? Number(e.target.value) : null }))
              }
              className="mt-1 w-full rounded-xl border-3 border-foreground bg-background px-3 py-2 font-normal"
            >
              <option value="">— none yet —</option>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={busy}
          className="rounded-full border-4 border-foreground bg-primary px-4 py-2 font-display text-lg text-primary-foreground shadow-pop transition-transform hover:-translate-y-0.5 disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save design"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border-3 border-foreground bg-card px-4 py-2 text-sm font-semibold"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
