import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell, Panel } from "@/components/AppShell";
import { INDIAN_BRIEF_SIZES, useDesigns, useOrders, useReadyMadeInventory } from "@/lib/inventory-store";
import { BRA_CUPS } from "@/lib/inventory-data";

export const Route = createFileRoute("/ready")({
  head: () => ({
    meta: [
      { title: "Ready-made stock · Divine Perception 11:11 Stockroom" },
      { name: "description", content: "Finished bras and briefs by design and size, and which sizes to make next." },
    ],
  }),
  component: ReadyPage,
});

type Piece = "bra" | "brief";
const key = (designId: number, piece: string, size: string) => `${designId}|${piece.toLowerCase()}|${size.toUpperCase()}`;

function sizeSort(a: string, b: string) {
  const ma = a.match(/^(\d+)([A-Z]+)$/i);
  const mb = b.match(/^(\d+)([A-Z]+)$/i);
  if (ma && mb) {
    return Number(ma[1] ?? 0) - Number(mb[1] ?? 0) ||
      BRA_CUPS.indexOf(ma[2]?.toUpperCase() ?? "") - BRA_CUPS.indexOf(mb[2]?.toUpperCase() ?? "");
  }
  return Number(a) - Number(b) || a.localeCompare(b);
}

function ReadyPage() {
  const { data: ready = [], isLoading } = useReadyMadeInventory();
  const { data: designs = [] } = useDesigns();
  const { data: orders = [] } = useOrders();
  const [piece, setPiece] = useState<Piece>("bra");
  const [stockedOnly, setStockedOnly] = useState(false);

  const stock = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of ready) {
      const k = key(r.design_id, r.product_type, r.size);
      m.set(k, (m.get(k) ?? 0) + Number(r.quantity));
    }
    return m;
  }, [ready]);

  // Pieces sold in the last 90 days (sample cuts left out).
  const demand = useMemo(() => {
    const since = Date.now() - 90 * 24 * 60 * 60 * 1000;
    const m = new Map<string, number>();
    for (const o of orders) {
      if (!o.design_id || !["completed", "returned"].includes(o.status)) continue;
      if (/sample/i.test(`${o.channel} ${o.notes}`)) continue;
      if (new Date(o.created_at).getTime() < since) continue;
      const k = key(o.design_id, o.product_type, o.size);
      m.set(k, (m.get(k) ?? 0) + Number(o.quantity));
    }
    return m;
  }, [orders]);

  const sizes = useMemo(() => {
    if (piece === "brief") return INDIAN_BRIEF_SIZES;
    const s = new Set<string>();
    for (const k of [...stock.keys(), ...demand.keys()]) {
      const parts = k.split("|");
      if (parts[1] === "bra" && parts[2]) s.add(parts[2]);
    }
    return [...s].sort(sizeSort);
  }, [piece, stock, demand]);

  const qty = (designId: number, size: string) => stock.get(key(designId, piece, size)) ?? 0;
  const sold = (designId: number, size: string) => demand.get(key(designId, piece, size)) ?? 0;

  const rows = designs
    .filter((d) => d.active)
    .filter((d) => !stockedOnly || sizes.some((s) => qty(d.id, s) > 0));

  const totals = { bra: 0, brief: 0 };
  for (const r of ready) totals[r.product_type === "brief" ? "brief" : "bra"] += Number(r.quantity);

  const makeNext = designs
    .flatMap((d) =>
      (["bra", "brief"] as const).flatMap((p) =>
        [...demand.entries()]
          .filter(([k]) => k.startsWith(`${d.id}|${p}|`))
          .map(([k, n]) => ({ design: d.name, piece: p, size: k.split("|")[2], sold: n, ready: stock.get(k) ?? 0 })),
      ),
    )
    .filter((x) => x.ready < x.sold)
    .sort((a, b) => b.sold - b.ready - (a.sold - a.ready))
    .slice(0, 12);

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div className="flex-1">
          <h1 className="font-display text-4xl">Ready-made stock</h1>
          <p className="text-sm text-muted-foreground">
            {totals.bra} bras · {totals.brief} briefs ready to ship · pink cells are sizes that sold recently but have none ready
          </p>
        </div>
        <div className="flex overflow-hidden rounded-full border-4 border-foreground bg-card text-sm font-bold">
          {(["bra", "brief"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPiece(p)}
              className={`px-4 py-2 capitalize ${p === "brief" ? "border-l-4 border-foreground" : ""} ${piece === p ? "bg-primary text-primary-foreground" : ""}`}
            >
              {p}s
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-full border-4 border-foreground bg-card px-4 py-2 text-sm font-semibold">
          <input type="checkbox" checked={stockedOnly} onChange={(e) => setStockedOnly(e.target.checked)} />
          Only designs with stock
        </label>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <Panel>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading ready-made stock…</p>
          ) : sizes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No ready-made {piece}s yet and none sold recently. Returned pieces land here when you log them on the{" "}
              <Link to="/orders" className="font-bold underline">Orders</Link> page.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-1 text-center text-sm">
                <thead className="font-display">
                  <tr>
                    <th className="sticky left-0 z-10 bg-card pr-3 text-left">Design</th>
                    {sizes.map((s) => (
                      <th key={s} className="px-1">{s}</th>
                    ))}
                    <th className="px-1">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d) => {
                    const total = sizes.reduce((n, s) => n + qty(d.id, s), 0);
                    return (
                      <tr key={d.id}>
                        <td className="sticky left-0 z-10 bg-card pr-3 text-left font-display">{d.name}</td>
                        {sizes.map((s) => {
                          const q = qty(d.id, s);
                          const n = sold(d.id, s);
                          const gap = q === 0 && n > 0;
                          return (
                            <td
                              key={s}
                              title={n ? `Sold ${n} in the last 90 days` : undefined}
                              className={`rounded-lg border-2 px-2 py-1 font-bold ${
                                q > 0
                                  ? "border-foreground bg-accent text-accent-foreground"
                                  : gap
                                    ? "border-foreground bg-primary text-primary-foreground"
                                    : "border-transparent text-muted-foreground"
                              }`}
                            >
                              {q > 0 ? q : gap ? "0" : "·"}
                            </td>
                          );
                        })}
                        <td className="px-2 font-display">{total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Make next" emoji="✂️">
          {makeNext.length === 0 ? (
            <p className="text-sm text-muted-foreground">No gaps: every size that sold in the last 90 days has stock ready.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {makeNext.map((x) => (
                <li key={`${x.design}-${x.piece}-${x.size}`} className="rounded-xl border-3 border-foreground bg-background px-3 py-2">
                  <span className="font-bold">{x.design}</span> · {x.piece} {x.size}
                  <span className="block text-xs text-muted-foreground">sold {x.sold} · {x.ready} ready</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
