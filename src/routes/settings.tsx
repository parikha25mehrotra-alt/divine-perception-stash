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

  const set = <K extends keyof CostSettings>(key: K, value: CostSettings[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const unitCost = (id: number | null) =>
    id ? Number(materials.find((m) => m.id === id)?.cost_per_unit ?? 0) : 0;

  const perPiece =
    (form.includeThread ? form.threadPerPiece * unitCost(form.threadMaterialId) : 0) +
    (form.includeGoldBag ? form.goldBagPerPiece * unitCost(form.goldBagMaterialId) : 0) +
    (form.includeLabel ? form.labelPerPiece * unitCost(form.labelMaterialId) : 0);
  const perOrder = form.includeOuter ? form.outerPerOrder * unitCost(form.outerMaterialId) : 0;

  return (
    <AppShell>
      <h1 className="mb-1 font-display text-4xl">Cost settings</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Decide what gets added on top of fabric and elastic when a piece is costed — and how much of it is
        used. These same amounts are deducted from stock when you record an order.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Per piece" emoji="🧵">
          <div className="space-y-4">
            <Toggle
              label="Hardware (rings, sliders, hooks, eyes)"
              hint="Fixed set on every bra"
              checked={form.includeHardware}
              onChange={(v) => set("includeHardware", v)}
            />
            <Line
              label="Thread"
              checked={form.includeThread}
              onToggle={(v) => set("includeThread", v)}
              amount={form.threadPerPiece}
              onAmount={(v) => set("threadPerPiece", v)}
              materialId={form.threadMaterialId}
              onMaterial={(v) => set("threadMaterialId", v)}
              materials={materials}
              suffix="per piece"
            />
            <Line
              label="Gold bag"
              checked={form.includeGoldBag}
              onToggle={(v) => set("includeGoldBag", v)}
              amount={form.goldBagPerPiece}
              onAmount={(v) => set("goldBagPerPiece", v)}
              materialId={form.goldBagMaterialId}
              onMaterial={(v) => set("goldBagMaterialId", v)}
              materials={materials}
              suffix="per piece"
            />
            <Line
              label="Fabric label"
              checked={form.includeLabel}
              onToggle={(v) => set("includeLabel", v)}
              amount={form.labelPerPiece}
              onAmount={(v) => set("labelPerPiece", v)}
              materialId={form.labelMaterialId}
              onMaterial={(v) => set("labelMaterialId", v)}
              materials={materials}
              suffix="per piece"
            />
          </div>
        </Panel>

        <Panel title="Per order" emoji="📦">
          <Line
            label="Outer packaging (red bag or box)"
            checked={form.includeOuter}
            onToggle={(v) => set("includeOuter", v)}
            amount={form.outerPerOrder}
            onAmount={(v) => set("outerPerOrder", v)}
            materialId={form.outerMaterialId}
            onMaterial={(v) => set("outerMaterialId", v)}
            materials={materials}
            suffix="per order"
          />

          <div className="mt-6 space-y-2">
            <label className="block text-sm font-semibold">
              Safety buffer per size ({form.safetyBuffer} pieces)
            </label>
            <input
              type="range"
              min={1}
              max={20}
              value={form.safetyBuffer}
              onChange={(e) => set("safetyBuffer", Number(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              How many pieces of each size you always want to be able to make. A fabric is flagged as low
              once it can no longer cover this many of the largest size.
            </p>
          </div>

          <div className="mt-6 rounded-2xl border-3 border-dashed border-foreground bg-background p-4 text-sm">
            <p className="font-semibold">Adds up to</p>
            <p>{money(perPiece)} on every piece</p>
            <p>{money(perOrder)} on every order</p>
          </div>

          <button
            onClick={() =>
              save.mutate(form, {
                onSuccess: () => toast.success("Cost settings saved"),
                onError: (e) => toast.error((e as Error).message),
              })
            }
            disabled={save.isPending}
            className="mt-5 w-full rounded-full border-4 border-foreground bg-primary px-5 py-2 font-display text-lg text-primary-foreground shadow-pop transition-transform hover:-translate-y-0.5 disabled:opacity-50"
          >
            {save.isPending ? "Saving…" : "Save settings"}
          </button>
        </Panel>
      </div>
    </AppShell>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 rounded-2xl border-3 border-foreground bg-background px-3 py-2">
      <input type="checkbox" className="mt-1" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
      </span>
    </label>
  );
}

function Line({
  label,
  checked,
  onToggle,
  amount,
  onAmount,
  materialId,
  onMaterial,
  materials,
  suffix,
}: {
  label: string;
  checked: boolean;
  onToggle: (v: boolean) => void;
  amount: number;
  onAmount: (v: number) => void;
  materialId: number | null;
  onMaterial: (v: number | null) => void;
  materials: MaterialRow[];
  suffix: string;
}) {
  return (
    <div className="rounded-2xl border-3 border-foreground bg-background px-3 py-2">
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={checked} onChange={(e) => onToggle(e.target.checked)} />
        {label}
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <input
          type="number"
          step="0.1"
          min="0"
          value={amount}
          onChange={(e) => onAmount(Number(e.target.value))}
          className="w-20 rounded-lg border-3 border-foreground bg-card px-2 py-1"
        />
        <span className="text-muted-foreground">{suffix} of</span>
        <select
          value={materialId ?? ""}
          onChange={(e) => onMaterial(e.target.value ? Number(e.target.value) : null)}
          className="min-w-0 flex-1 rounded-lg border-3 border-foreground bg-card px-2 py-1"
        >
          <option value="">— pick a material —</option>
          {materials.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
