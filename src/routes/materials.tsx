import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/AppShell";
import categoryIcons from "@/assets/category-icons.png";
import {
  CATEGORY_LABELS,
  SHELVES,
  UNIT_LABEL,
  isLow,
  money,
  shelfOf,
  stockValue,
  toCsv,
  useMaterials,
  useUpdateMaterial,
  type MaterialRow,
  type ShelfId,
} from "@/lib/inventory-store";

type Search = { shelf?: ShelfId };

export const Route = createFileRoute("/materials")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    shelf: (s["shelf"] as ShelfId) || undefined,
  }),
  head: () => ({
    meta: [
      { title: "Materials · Divine Perception 11:11 Stockroom" },
      {
        name: "description",
        content: "Browse fabrics, elastics, hardware, threads, stickers and packaging and edit stock levels.",
      },
      { property: "og:title", content: "Materials · Divine Perception 11:11 Stockroom" },
      { property: "og:description", content: "Every raw material, grouped into shelves and editable live." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MaterialsPage,
});

function MaterialsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: materials = [], isLoading } = useMaterials();
  const update = useUpdateMaterial();
  const [query, setQuery] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const shelf: ShelfId = search.shelf ?? "fabric";

  const shelfItems = useMemo(
    () => materials.filter((m) => shelfOf(m.category) === shelf),
    [materials, shelf],
  );

  const visible = shelfItems.filter((m) => {
    if (lowOnly && !isLow(m)) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      (CATEGORY_LABELS[m.category] ?? m.category).toLowerCase().includes(q) ||
      m.supplier_name.toLowerCase().includes(q)
    );
  });

  const grouped = useMemo(() => {
    const map = new Map<string, MaterialRow[]>();
    for (const m of visible) {
      const arr = map.get(m.category) ?? [];
      arr.push(m);
      map.set(m.category, arr);
    }
    return [...map.entries()];
  }, [visible]);

  function exportCsv() {
    const blob = new Blob([toCsv(materials)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "divine-perception-materials.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Spreadsheet downloaded");
  }

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div className="flex-1">
          <h1 className="font-display text-4xl">The shelves</h1>
          <p className="text-sm text-muted-foreground">
            {materials.length} materials · {money(stockValue(materials))} of stock on hand
          </p>
        </div>
        <img
          src={categoryIcons}
          alt="Cartoon icons of fabric, elastic, hardware, thread, stickers and a parcel"
          width={1024}
          height={768}
          loading="lazy"
          className="hidden h-20 w-auto animate-float sm:block"
        />
        <button
          onClick={exportCsv}
          className="rounded-full border-4 border-foreground bg-accent px-4 py-2 font-semibold shadow-pop-sm transition-transform hover:-translate-y-0.5"
        >
          ⬇︎ Export spreadsheet
        </button>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {SHELVES.map((s) => {
          const count = materials.filter((m) => shelfOf(m.category) === s.id).length;
          const active = s.id === shelf;
          return (
            <button
              key={s.id}
              onClick={() => navigate({ search: { shelf: s.id } })}
              className={`rounded-full border-4 border-foreground px-4 py-2 text-sm font-bold shadow-pop-sm transition-transform hover:-translate-y-0.5 ${
                active ? "bg-primary text-primary-foreground" : "bg-card"
              }`}
            >
              <span className="mr-1">{s.emoji}</span>
              {s.label} <span className="opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search this shelf…"
          className="min-w-52 flex-1 rounded-full border-4 border-foreground bg-card px-4 py-2 outline-none focus:ring-4 focus:ring-ring/40"
        />
        <label className="flex cursor-pointer items-center gap-2 rounded-full border-4 border-foreground bg-card px-4 py-2 text-sm font-semibold">
          <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
          Only low stock
        </label>
      </div>

      {isLoading ? (
        <Panel>
          <p className="text-sm text-muted-foreground">Loading your stock…</p>
        </Panel>
      ) : (
        <div className="space-y-6">
          {grouped.map(([category, items]) => (
            <Panel key={category} title={CATEGORY_LABELS[category] ?? category} emoji="•">
              <div className="grid gap-3 md:grid-cols-2">
                {items.map((m) => (
                  <MaterialCard
                    key={m.id}
                    material={m}
                    onSave={(patch) =>
                      update.mutate(
                        { id: m.id, patch },
                        { onSuccess: () => toast.success(`${m.name} updated`) },
                      )
                    }
                  />
                ))}
              </div>
            </Panel>
          ))}
          {grouped.length === 0 ? (
            <Panel>
              <p className="text-sm text-muted-foreground">Nothing matches that search.</p>
            </Panel>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}

function MaterialCard({
  material,
  onSave,
}: {
  material: MaterialRow;
  onSave: (patch: Partial<MaterialRow>) => void;
}) {
  const [qty, setQty] = useState(String(material.quantity));
  const [threshold, setThreshold] = useState(String(material.low_stock_threshold));
  const [cost, setCost] = useState(String(material.cost_per_unit));
  const dirty =
    Number(qty) !== Number(material.quantity) ||
    Number(threshold) !== Number(material.low_stock_threshold) ||
    Number(cost) !== Number(material.cost_per_unit);
  const low = isLow(material);

  return (
    <div
      className={`rounded-2xl border-4 border-foreground p-4 shadow-pop-sm transition-transform hover:-translate-y-0.5 ${
        low ? "bg-destructive/10" : "bg-background"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display text-lg leading-tight">{material.name}</p>
          <p className="text-xs text-muted-foreground">
            {material.supplier_name || "No supplier"}
            {material.supplier_phone ? ` · ${material.supplier_phone}` : ""}
          </p>
        </div>
        {low ? (
          <span className="animate-wiggle rounded-full border-3 border-foreground bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground">
            low
          </span>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-semibold">
        <label className="space-y-1">
          <span className="block opacity-70">In stock ({UNIT_LABEL[material.unit] ?? material.unit})</span>
          <input
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            inputMode="decimal"
            className="w-full rounded-lg border-3 border-foreground bg-card px-2 py-1"
          />
        </label>
        <label className="space-y-1">
          <span className="block opacity-70">Alert at</span>
          <input
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            inputMode="decimal"
            className="w-full rounded-lg border-3 border-foreground bg-card px-2 py-1"
          />
        </label>
        <label className="space-y-1">
          <span className="block opacity-70">Cost / unit</span>
          <input
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            inputMode="decimal"
            className="w-full rounded-lg border-3 border-foreground bg-card px-2 py-1"
          />
        </label>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          Value {money(Number(material.quantity) * Number(material.cost_per_unit))}
        </span>
        <button
          disabled={!dirty}
          onClick={() =>
            onSave({
              quantity: Number(qty) || 0,
              low_stock_threshold: Number(threshold) || 0,
              cost_per_unit: Number(cost) || 0,
            })
          }
          className="rounded-full border-3 border-foreground bg-primary px-3 py-1 font-bold text-primary-foreground disabled:opacity-40"
        >
          Save
        </button>
      </div>
    </div>
  );
}
