import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/AppShell";
import { MaterialPhoto } from "@/components/MaterialPhoto";
import { UNIT_LABEL, isLow, useMaterials, useUpdateMaterial, type MaterialRow } from "@/lib/inventory-store";
import { isColourName } from "@/lib/units";

export const Route = createFileRoute("/colours")({
  head: () => ({
    meta: [
      { title: "Colour grid · Divine Perception 11:11 Stockroom" },
      { name: "description", content: "Every colour's band, closure, elastic and thread stock on one screen." },
    ],
  }),
  component: ColoursPage,
});

const COLUMNS = [
  { id: "band_fabric", label: "Band fabric" },
  { id: "closure_fabric", label: "Closure fabric" },
  { id: "foldover_elastic", label: "Foldover elastic" },
  { id: "band_elastic", label: "Band elastic" },
  { id: "thread", label: "Thread" },
] as const;

type GridRow = { label: string; cells: Record<string, MaterialRow[]> };

const colourKey = (name: string) => name.trim().replace(/\s+/g, " ").toUpperCase();

function ColoursPage() {
  const { data: materials = [], isLoading } = useMaterials();
  const [query, setQuery] = useState("");
  const [lowOnly, setLowOnly] = useState(false);

  const rows = useMemo(() => {
    const map = new Map<string, GridRow>();
    for (const m of materials) {
      if (!COLUMNS.some((c) => c.id === m.category) || !isColourName(m.name)) continue;
      const key = colourKey(m.name);
      const row = map.get(key) ?? { label: m.name.trim(), cells: {} };
      row.cells[m.category] = [...(row.cells[m.category] ?? []), m];
      map.set(key, row);
    }
    const q = query.trim().toLowerCase();
    return [...map.values()]
      .filter((r) => !q || r.label.toLowerCase().includes(q))
      .filter((r) => !lowOnly || Object.values(r.cells).flat().some(isLow))
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  }, [materials, query, lowOnly]);

  const lowCount = materials.filter((m) => COLUMNS.some((c) => c.id === m.category) && isLow(m)).length;

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div className="flex-1">
          <h1 className="font-display text-4xl">Colour grid</h1>
          <p className="text-sm text-muted-foreground">
            Every colour across band, closure, elastic and thread · {lowCount} running low · click an amount to edit
          </p>
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a colour…"
          className="min-w-52 rounded-full border-4 border-foreground bg-card px-4 py-2 outline-none focus:ring-4 focus:ring-ring/40"
        />
        <label className="flex cursor-pointer items-center gap-2 rounded-full border-4 border-foreground bg-card px-4 py-2 text-sm font-semibold">
          <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
          Only colours with low stock
        </label>
      </div>

      <Panel>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading your stock…</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No colours match.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-left text-sm">
              <thead className="font-display text-sm">
                <tr>
                  <th className="sticky left-0 z-10 bg-card py-2 pr-4">Colour</th>
                  {COLUMNS.map((c) => (
                    <th key={c.id} className="px-2 py-2">{c.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label} className="align-top">
                    <td className="sticky left-0 z-10 border-t-2 border-foreground/20 bg-card py-2 pr-4 font-display text-base">
                      {r.label}
                    </td>
                    {COLUMNS.map((c) => (
                      <td key={c.id} className="border-t-2 border-foreground/20 px-2 py-2">
                        <StockCell items={r.cells[c.id]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-muted-foreground">Amounts are in cm (elastic, thread) and cm² (fabric). Red = at or below the low-stock level.</p>
      </Panel>
    </AppShell>
  );
}

function StockCell({ items }: { items: MaterialRow[] | undefined }) {
  if (!items || items.length === 0) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="flex flex-col gap-1">
      {items.map((m) => (
        <div key={m.id} className="flex items-center gap-1.5">
          <MaterialPhoto m={m} size="h-7 w-7" />
          <QtyChip m={m} />
        </div>
      ))}
    </div>
  );
}

function QtyChip({ m }: { m: MaterialRow }) {
  const update = useUpdateMaterial();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(m.quantity));
  const low = isLow(m);

  if (editing) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update.mutate(
            { id: m.id, patch: { quantity: Number(value) || 0 } },
            {
              onSuccess: () => {
                toast.success(`${m.name} updated`);
                setEditing(false);
              },
              onError: (err: unknown) => toast.error(String((err as Error).message ?? err)),
            },
          );
        }}
        className="flex items-center gap-1"
      >
        <input
          autoFocus
          type="number"
          min={0}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-24 rounded-lg border-3 border-foreground bg-background px-2 py-1 text-xs"
        />
        <button type="submit" disabled={update.isPending} className="rounded-lg border-3 border-foreground bg-accent px-2 py-1 text-xs font-bold">
          Save
        </button>
        <button type="button" onClick={() => setEditing(false)} className="px-1 text-xs font-bold opacity-70" aria-label="Cancel">
          ✕
        </button>
      </form>
    );
  }

  return (
    <button
      onClick={() => {
        setValue(String(m.quantity));
        setEditing(true);
      }}
      title="Click to edit stock"
      className={`w-fit rounded-lg border-3 border-foreground px-2 py-1 text-left text-xs font-bold transition-transform hover:-translate-y-0.5 ${
        low ? "bg-destructive text-destructive-foreground" : "bg-accent text-accent-foreground"
      }`}
    >
      {m.quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 })} {UNIT_LABEL[m.unit] ?? m.unit}
    </button>
  );
}
