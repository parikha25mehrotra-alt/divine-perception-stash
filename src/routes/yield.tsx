import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Panel, Stat } from "@/components/AppShell";
import { setYield, useDesigns, useMaterials } from "@/lib/inventory-store"; import { fabricMetres } from "@/lib/units";

/** Brief size normally sold with each bra band size. */
const BAND_TO_BRIEF: Record<string, string> = {
  "30": "8",
  "32": "10",
  "34": "12",
  "36": "14",
  "38": "16",
  "40": "18",
  "42": "20",
  "44": "22",
  "46": "24",
  "48": "24",
};
function briefFor(braSize: string) {
  return BAND_TO_BRIEF[braSize.match(/\d+/)?.[0] ?? "34"] ?? "12";
}
import {
  BRA_MAIN_MAP,
  BRA_SIZES,
  BRIEF_MAP,
  BRIEF_SIZES,
  getDesignYield,
  getFabricTier,
  getSizesAtRisk,
  MAX_BRA_CM2,
  MAX_BRIEF_CM2,
} from "@/lib/inventory-data";

export const Route = createFileRoute("/yield")({
  head: () => ({
    meta: [
      { title: "Yield calculator · Divine Perception 11:11 Stockroom" },
      {
        name: "description",
        content: "Work out how many bras and briefs each fabric can still make, size by size.",
      },
      { property: "og:title", content: "Yield calculator · Divine Perception 11:11" },
      { property: "og:description", content: "How many pieces each fabric can still make, size by size." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: YieldPage,
});

function YieldPage() {
  const { data: designs = [] } = useDesigns();
  const { data: materials = [] } = useMaterials();
  const [designId, setDesignId] = useState<number | null>(null);
  const [buffer, setBuffer] = useState(5);

  const design = designs.find((d) => d.id === designId) ?? designs[0];
  const fabric = materials.find((m) => m.id === design?.main_fabric_id);
  const cm2 = Number(fabric?.quantity ?? 0);
  const y = getDesignYield(cm2);
  const tier = getFabricTier(cm2, buffer);
  const risk = getSizesAtRisk(cm2, buffer);
  const sets = setYield(cm2);

  return (
    <AppShell>
      <h1 className="mb-1 font-display text-4xl">Yield calculator</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Pick a design and see exactly what its main fabric can still become.
      </p>

      <Panel className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-semibold">
            <span className="opacity-70">Design</span>
            <select
              value={design?.id ?? ""}
              onChange={(e) => setDesignId(Number(e.target.value))}
              className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
            >
              {designs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold">
            <span className="opacity-70">Safety buffer per size ({buffer} pieces)</span>
            <input
              type="range"
              min={1}
              max={20}
              value={buffer}
              onChange={(e) => setBuffer(Number(e.target.value))}
              className="w-full"
            />
            <span className="block text-xs font-normal text-muted-foreground">
              How many pieces of each size you always want to be able to make. Sizes that can't reach this
              number are highlighted below.
            </span>
          </label>
        </div>
      </Panel>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Fabric left" value={fabricMetres(cm2)} sub={`${cm2.toLocaleString()} cm² · ${fabric?.name ?? "—"}`} tone="secondary" />
        <Stat label="Bras possible" value={`${y.minBra}–${y.maxBra}`} sub="largest → smallest size" tone="primary" />
        <Stat
          label="Briefs possible"
          value={`${y.minBrief}–${y.maxBrief}`}
          sub="largest → smallest size"
          tone="accent"
        />
        <Stat
          label="Sets possible"
          value={`${sets.minSets}–${sets.maxSets}`}
          sub="1 bra + 1 brief together"
          tone="primary"
        />
        <Stat
          label="Status"
          value={tier.tier === "critical" ? "Critical" : tier.tier === "brief_low" ? "Briefs low" : "Healthy"}
          sub={`bra buffer needs ${Math.round(tier.braSafetyPool).toLocaleString()} cm²`}
          tone={tier.tier === "critical" ? "destructive" : tier.tier === "brief_low" ? "accent" : "secondary"}
        />
      </div>

      <Panel title="Sets by size" emoji="💝" className="mb-6">
        <p className="mb-3 text-xs text-muted-foreground">
          A set is one bra and one matching brief cut from the same main fabric.
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {BRA_SIZES.map((s) => {
            const per = (BRA_MAIN_MAP[s] ?? 0) + (BRIEF_MAP[briefFor(s)]?.main ?? 0);
            const n = per ? Math.floor(cm2 / per) : 0;
            return (
              <div
                key={s}
                className={`rounded-xl border-3 border-foreground p-2 text-center text-xs font-bold ${
                  n < buffer ? "bg-destructive/15" : "bg-background"
                }`}
              >
                <span className="block font-display text-base">{s}</span>
                {n} sets
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Bras by size" emoji="👙">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {BRA_SIZES.map((s) => {
              const per = BRA_MAIN_MAP[s] ?? 0;
              const n = per ? Math.floor(cm2 / per) : 0;
              const atRisk = risk.bra.includes(s);
              return (
                <div
                  key={s}
                  className={`rounded-xl border-3 border-foreground p-2 text-center text-xs font-bold ${
                    atRisk ? "bg-destructive/15" : "bg-background"
                  }`}
                >
                  <span className="block font-display text-base">{s}</span>
                  {n} pcs
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Largest bra uses {MAX_BRA_CM2} cm². Highlighted sizes can't cover your {buffer}-piece buffer.
          </p>
        </Panel>

        <Panel title="Briefs by size" emoji="🩲">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {BRIEF_SIZES.map((s) => {
              const per = BRIEF_MAP[s]?.main ?? 0;
              const n = per ? Math.floor(cm2 / per) : 0;
              const atRisk = risk.brief.includes(s);
              return (
                <div
                  key={s}
                  className={`rounded-xl border-3 border-foreground p-2 text-center text-xs font-bold ${
                    atRisk ? "bg-destructive/15" : "bg-background"
                  }`}
                >
                  <span className="block font-display text-base">{s}</span>
                  {n} pcs
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Largest brief uses {MAX_BRIEF_CM2} cm² of main fabric.
          </p>
        </Panel>
      </div>
    </AppShell>
  );
}
