import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/AppShell";
import {
  UNIT_LABEL,
  money,
  planDeductions,
  useDesigns,
  useMaterials,
  useOrders,
  useRecordOrder,
  useUpdateOrder,
} from "@/lib/inventory-store";
import { BRA_SIZES, BRIEF_SIZES, calcMaterialCost } from "@/lib/inventory-data";
import { toLegacy, toLegacyMaterials } from "./designs";

export const Route = createFileRoute("/orders")({
  head: () => ({
    meta: [
      { title: "Orders · Divine Perception 11:11 Stockroom" },
      {
        name: "description",
        content: "Record a sold piece and watch every material it uses come off your stock automatically.",
      },
      { property: "og:title", content: "Orders · Divine Perception 11:11 Stockroom" },
      { property: "og:description", content: "Record orders and deduct materials automatically." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrdersPage,
});

function OrdersPage() {
  const { data: designs = [] } = useDesigns();
  const { data: materials = [] } = useMaterials();
  const { data: orders = [] } = useOrders();
  const record = useRecordOrder();
  const updateOrder = useUpdateOrder();

  const [designId, setDesignId] = useState<number | null>(null);
  const [productType, setProductType] = useState<"bra" | "brief">("bra");
  const [size, setSize] = useState("34C");
  const [quantity, setQuantity] = useState(1);
  const [channel, setChannel] = useState("Website");
  const [notes, setNotes] = useState("");
  const [finishingUnfinished, setFinishingUnfinished] = useState(false);

  const design = designs.find((d) => d.id === designId) ?? designs[0];
  const sizes = productType === "bra" ? BRA_SIZES : BRIEF_SIZES;
  const chosenSize = sizes.includes(size) ? size : (sizes[0] as string);
  const unfinished = orders.filter((o) => o.status === "partial");
  const unfinishedForDesign = unfinished.filter((o) => o.design_id === design?.id);

  const deductions =
    design && materials.length
      ? planDeductions(productType, chosenSize, quantity, design, materials)
      : [];
  const cost = design
    ? calcMaterialCost(productType, chosenSize, toLegacy(design), toLegacyMaterials(materials)) * quantity
    : 0;
  const shortfall = deductions.filter((d) => {
    const m = materials.find((x) => x.id === d.materialId);
    return m ? Number(m.quantity) < d.amount : false;
  });

  return (
    <AppShell>
      <h1 className="mb-1 font-display text-4xl">Orders</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Record what you made or sold — every material below comes off your shelves.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Record a piece" emoji="✏️">
          <div className="grid gap-3 text-sm font-semibold">
            <label className="space-y-1">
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

            <div className="flex gap-2">
              {(["bra", "brief"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setProductType(t);
                    setSize(t === "bra" ? "34C" : "12");
                  }}
                  className={`flex-1 rounded-xl border-3 border-foreground px-3 py-2 capitalize transition-transform hover:-translate-y-0.5 ${
                    productType === t ? "bg-primary text-primary-foreground" : "bg-background"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="opacity-70">Size</span>
                <select
                  value={chosenSize}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
                >
                  {sizes.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="opacity-70">Quantity</span>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
                />
              </label>
            </div>
            {(() => {
              const made = [
                ...new Set(
                  orders
                    .filter((o) => o.design_id === design?.id && o.product_type === productType && o.status !== "returned")
                    .map((o) => o.size),
                ),
              ];
              return made.length ? (
                <p className="text-xs text-muted-foreground">Already made for this design: {made.join(", ")}</p>
              ) : null;
            })()}

            <label className="space-y-1">
              <span className="opacity-70">Where from</span>
              <input
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
              />
            </label>

            <label className="space-y-1">
              <span className="opacity-70">Notes</span>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border-3 border-foreground bg-background px-3 py-2 font-semibold">
              <input
                type="checkbox"
                checked={finishingUnfinished}
                onChange={(e) => setFinishingUnfinished(e.target.checked)}
              />
              Finishing an unfinished piece (fabric was already deducted)
            </label>

            <button
              disabled={!design || record.isPending}
              onClick={() =>
                design &&
                record.mutate(
                  {
                    design,
                    productType,
                    size: chosenSize,
                    quantity,
                    channel,
                    notes: finishingUnfinished && !notes ? "Picked up an unfinished piece" : notes,
                    materials,
                    deduct: !finishingUnfinished,
                  },
                  {
                    onSuccess: () => toast.success("Order recorded and stock updated"),
                    onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
                  },
                )
              }
              className="rounded-full border-4 border-foreground bg-primary px-4 py-2 font-display text-lg text-primary-foreground shadow-pop transition-transform hover:-translate-y-0.5 disabled:opacity-50"
            >
              {record.isPending ? "Saving…" : "Record & deduct"}
            </button>
          </div>
        </Panel>

        <Panel title="Unfinished pieces" emoji="🧵">
          {unfinished.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing half-made right now.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {unfinished.map((o) => (
                <li
                  key={o.id}
                  className="flex flex-wrap items-center gap-2 rounded-xl border-3 border-foreground bg-background px-3 py-2"
                >
                  <span className="font-semibold">{o.design_name}</span>
                  <span className="capitalize">
                    {o.product_type} {o.size} × {o.quantity}
                  </span>
                  <button
                    onClick={() => {
                      const d = designs.find((x) => x.id === o.design_id);
                      if (d) setDesignId(d.id);
                      setProductType(o.product_type === "brief" ? "brief" : "bra");
                      setSize(o.size);
                      setFinishingUnfinished(true);
                      toast.info("Size picked — tick ‘finishing an unfinished piece’ is already on");
                    }}
                    className="ml-auto rounded-full border-3 border-foreground bg-secondary px-3 py-1 text-xs font-bold"
                  >
                    Use this
                  </button>
                </li>
              ))}
            </ul>
          )}
          {unfinishedForDesign.length > 0 ? null : (
            <p className="mt-2 text-xs text-muted-foreground">
              Pieces marked “partial” (from Rose or edited here) show up so you can pick them back up.
            </p>
          )}
        </Panel>

        <Panel title="What this uses" emoji="🔍">
          <p className="mb-3 text-sm">
            Material cost for this order: <strong>{money(cost)}</strong>
          </p>
          {shortfall.length > 0 ? (
            <p className="mb-3 animate-wiggle rounded-xl border-3 border-foreground bg-destructive px-3 py-2 text-sm font-bold text-destructive-foreground">
              Not enough {shortfall.map((s) => s.label).join(", ")} for this order.
            </p>
          ) : null}
          <ul className="space-y-1 text-sm">
            {deductions.map((d) => {
              const m = materials.find((x) => x.id === d.materialId);
              return (
                <li
                  key={`${d.materialId}-${d.label}`}
                  className="flex justify-between gap-2 rounded-lg border-3 border-foreground bg-background px-3 py-1"
                >
                  <span>
                    {d.label} <span className="text-muted-foreground">({m?.name})</span>
                  </span>
                  <span className="whitespace-nowrap font-semibold">
                    −{d.amount.toLocaleString()} {UNIT_LABEL[m?.unit ?? "count"]}
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title="Order history" emoji="📜" className="mt-6">
        {orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="font-display">
                <tr>
                  <th className="py-2">When</th>
                  <th>Design</th>
                  <th>Piece</th>
                  <th>Qty</th>
                  <th>From</th>
                  <th>Status</th>
                  <th>Main fabric used</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t-2 border-foreground/20">
                    <td className="py-2">{new Date(o.created_at).toLocaleString()}</td>
                    <td>{o.design_name}</td>
                    <td className="capitalize">
                      {o.product_type} {o.size}
                    </td>
                    <td>{o.quantity}</td>
                    <td>{o.channel}</td>
                    <td>
                      <select
                        value={o.status ?? "completed"}
                        onChange={(e) =>
                          updateOrder.mutate(
                            { id: o.id, patch: { status: e.target.value } },
                            { onSuccess: () => toast.success("Status updated") },
                          )
                        }
                        className="rounded-lg border-3 border-foreground bg-card px-1 py-0.5 text-xs font-semibold"
                      >
                        <option value="completed">✓ completed</option>
                        <option value="partial">🧵 partial</option>
                        <option value="returned">↩ returned</option>
                      </select>
                    </td>
                    <td>{Number(o.fabric_used).toLocaleString()} cm²</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </AppShell>
  );
}
