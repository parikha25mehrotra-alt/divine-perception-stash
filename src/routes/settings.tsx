import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell, Panel } from "@/components/AppShell";
import {
  DEFAULT_COST_SETTINGS,
  money,
  useCostSettings,
  useMaterials,
  useSaveCostSettings,
  type CostItem,
  type CostSettings,
  type MaterialRow,
} from "@/lib/inventory-store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Cost settings · Divine Perception 11:11 Stockroom" },
      {
        name: "description",
        content:
          "Choose what counts towards the cost of every piece: thread, gold bags, outer packaging, labels and hardware.",
      },
      { property: "og:title", content: "Cost settings · Divine Perception 11:11" },
      { property: "og:description", content: "Decide what is included in the cost of each piece." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: saved } = useCostSettings();
  const { data: materials = [] } = useMaterials();
  const save = useSaveCostSettings();
  const [form, setForm] = useState<CostSettings>(DEFAULT_COST_SETTINGS);

  useEffect(() => {
    if (saved) setForm(saved);
  }, [saved]);

  const unitCost = (id: number | null) =>
    id ? Number(materials.find((m) => m.id === id)?.cost_per_unit ?? 0) : 0;
  const updateItem = (id: string, patch: Partial<CostItem>) =>
    setForm((f) => ({ ...f, items: f.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const removeItem = (id: string) => setForm((f) => ({ ...f, items: f.items.filter((i) => i.id !== id) }));
  const addItem = (per: "piece" | "order") =>
    setForm((f) => ({
      ...f,
      items: [
        ...f.items,
        { id: crypto.randomUUID(), label: "New item", materialId: null, amount: 1, per, enabled: true },
      ],
    }));

  const total = (per: "piece" | "order") =>
    form.items
      .filter((i) => i.enabled && i.per === per)
      .reduce((s, i) => s + i.amount * unitCost(i.materialId), 0);

  const section = (per: "piece" | "order") => {
    const list = form.items.filter((i) => i.per === per);
    return (
      <div className="space-y-3">
        {list.length === 0 ? <p className="text-sm text-muted-foreground">Nothing added yet.</p> : null}
        {list.map((i) => (
          <ItemRow
            key={i.id}
            item={i}
            materials={materials}
            unitCost={unitCost(i.materialId)}
            onChange={(patch) => updateItem(i.id, patch)}
            onRemove={() => removeItem(i.id)}
          />
        ))}
        <button
          onClick={() => addItem(per)}
          className="w-full rounded-2xl border-3 border-dashed border-foreground bg-background px-3 py-2 text-sm font-semibold hover:bg-accent/30"
        >
          + Add an item per {per}
        </button>
        <p className="text-right text-sm font-semibold">
          Adds {money(total(per))} to every {per}
        </p>
      </div>
    );
  };

  return (
    <AppShell>
      <h1 className="mb-1 font-display text-4xl">Cost settings</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        Fabric and elastic are always costed from the pattern. Here you list the extras that go into each
        piece or order — add, rename, switch off or remove anything. Ticked items are also taken out of stock
        when you record an order.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Every piece uses" emoji="🧵">
          <div className="mb-3 rounded-2xl border-3 border-foreground bg-background px-3 py-2">
            <label className="block text-sm font-semibold" htmlFor="fabric-wastage">
              Fabric cutting wastage: {form.fabricWastagePercent}%
            </label>
            <input
              id="fabric-wastage"
              type="range"
              min={0}
              max={33.33}
              step={0.01}
              value={form.fabricWastagePercent}
              onChange={(e) => setForm((f) => ({ ...f, fabricWastagePercent: Number(e.target.value) }))}
              className="mt-2 w-full"
            />
            <p className="text-xs text-muted-foreground">
              Added to main, inner, band and closure fabric. Start near 10%; use up to 33.33% for one-third wastage.
            </p>
          </div>
          <label className="mb-3 flex items-start gap-3 rounded-2xl border-3 border-foreground bg-background px-3 py-2">
            <input
              type="checkbox"
              className="mt-1"
              checked={form.includeHardware}
              onChange={(e) => setForm((f) => ({ ...f, includeHardware: e.target.checked }))}
            />
            <span>
              <span className="block text-sm font-semibold">Bra hardware from the pattern</span>
              <span className="block text-xs text-muted-foreground">Rings, sliders, hooks and eyes</span>
            </span>
          </label>
          {section("piece")}
        </Panel>

        <Panel title="Every order uses" emoji="📦">
          {section("order")}

          <div className="mt-6 space-y-2 rounded-2xl border-3 border-foreground bg-background p-3">
            <label className="block text-sm font-semibold">Safety buffer: {form.safetyBuffer} pieces per size</label>
            <input
              type="range"
              min={1}
              max={20}
              value={form.safetyBuffer}
              onChange={(e) => setForm((f) => ({ ...f, safetyBuffer: Number(e.target.value) }))}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              A fabric turns “low” once it can no longer make this many of the largest size.
            </p>
          </div>
              </Panel>

        <Panel title="Every set uses" emoji="🎁">
          <p className="mb-3 text-xs text-muted-foreground">
            Taken once per set (bra + brief), counted on the bra. Tick “Not used when the piece is part of a set”
            on any single-piece item this replaces.
          </p>
          {section("set")}
        </Panel>
      </div>

      <div className="sticky bottom-4 mt-6 flex flex-wrap items-center gap-3 rounded-full border-4 border-foreground bg-card px-5 py-3 shadow-pop">
        <span className="text-sm">
                A single bra or brief costs <b>{money(total("piece"))}</b> extra, plus <b>{money(total("order"))}</b> per order
          and <b>{money(total("set"))}</b> per set.
        </span>
        <button
          onClick={() => setForm(DEFAULT_COST_SETTINGS)}
          className="ml-auto rounded-full border-3 border-foreground bg-background px-4 py-1 text-sm font-semibold"
        >
          Reset
        </button>
        <button
          onClick={() =>
            save.mutate(form, {
              onSuccess: () => toast.success("Cost settings saved"),
              onError: (e) => toast.error((e as Error).message),
            })
          }
          disabled={save.isPending}
          className="rounded-full border-3 border-foreground bg-primary px-5 py-1 font-display text-primary-foreground disabled:opacity-50"
        >
          {save.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </AppShell>
  );
}

function ItemRow({
  item,
  materials,
  unitCost,
  onChange,
  onRemove,
}: {
  item: CostItem;
  materials: MaterialRow[];
  unitCost: number;
  onChange: (patch: Partial<CostItem>) => void;
  onRemove: () => void;
}) {
  return (
    <div className={`rounded-2xl border-3 border-foreground bg-background px-3 py-2 ${item.enabled ? "" : "opacity-60"}`}>
      <div className="flex items-center gap-2">
        <input type="checkbox" checked={item.enabled} onChange={(e) => onChange({ enabled: e.target.checked })} />
        <input
          value={item.label}
          onChange={(e) => onChange({ label: e.target.value })}
          className="min-w-0 flex-1 rounded-lg border-2 border-transparent bg-transparent px-1 text-sm font-semibold hover:border-foreground focus:border-foreground"
        />
        <span className="text-xs font-semibold">{money(item.amount * unitCost)}</span>
        <button onClick={onRemove} aria-label="Remove item" className="rounded-full px-2 text-lg leading-none hover:bg-destructive/20">
          ×
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <input
          type="number"
          step="0.1"
          min="0"
          value={item.amount}
          onChange={(e) => onChange({ amount: Number(e.target.value) })}
          className="w-20 rounded-lg border-3 border-foreground bg-card px-2 py-1"
        />
        <span className="text-muted-foreground">×</span>
        <select
          value={item.materialId ?? ""}
          onChange={(e) => onChange({ materialId: e.target.value ? Number(e.target.value) : null })}
          className="min-w-0 flex-1 rounded-lg border-3 border-foreground bg-card px-2 py-1"
        >
          <option value="">— pick from stock —</option>
          {materials.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({money(Number(m.cost_per_unit))} each)
            </option>
          ))}
        </select>
        <select
          value={item.per}
          onChange={(e) => onChange({ per: e.target.value as "piece" | "order" })}
          className="rounded-lg border-3 border-foreground bg-card px-2 py-1"
        >
          <option value="piece">per piece</option>
                <option value="order">per order</option>
          <option value="set">per set</option>
        </select>
      </div>
      {item.per === "set" ? (
        <p className="mt-2 text-xs text-muted-foreground">Taken once per set, counted on the bra.</p>
      ) : (
        <label className="mt-2 flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={!!item.skipInSet}
            onChange={(e) => onChange({ skipInSet: e.target.checked })}
          />
          <span>Not used when the piece is part of a set</span>
        </label>
      )}
    </div>
  );
}
