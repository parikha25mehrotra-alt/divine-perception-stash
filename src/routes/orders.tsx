import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/AppShell";
import { MaterialPhoto } from "@/components/MaterialPhoto";
import {
  INDIAN_BRIEF_SIZES,
  UNIT_LABEL,
  money,
  patternRecipe,
  planDeductions,
  useCostSettings,
  useDesigns,
  useLogReturnedPiece,
  useMarkOrderReturned,
  useMaterials,
  useOrders,
  usePatterns,
  useReadyMadeInventory,
  useRecordOrder,
  useUndoOrder,
  useUpdateOrder,
  type DesignRow,
  type OrderRow,
} from "@/lib/inventory-store";
import { BRA_SIZES } from "@/lib/inventory-data";

export const Route = createFileRoute("/orders")({
  head: () => ({
    meta: [
      { title: "Orders · Divine Perception 11:11 Stockroom" },
      {
        name: "description",
        content: "Record completed, returned and unfinished pieces, with exact chart-based material deductions.",
      },
      { property: "og:title", content: "Orders · Divine Perception 11:11 Stockroom" },
      { property: "og:description", content: "Record orders, returns and ready-made stock without deducting twice." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrdersPage,
});

type Fulfillment = "materials" | "ready" | "unfinished";

function OrdersPage() {
  const { data: designs = [] } = useDesigns();
  const { data: materials = [] } = useMaterials();
  const { data: orders = [] } = useOrders();
  const { data: patterns = [] } = usePatterns();
  const { data: costSettings } = useCostSettings();
  const { data: readyMade = [] } = useReadyMadeInventory();
  const record = useRecordOrder();
  const updateOrder = useUpdateOrder();
  const markReturned = useMarkOrderReturned();
  const logReturned = useLogReturnedPiece();
  const undo = useUndoOrder();

  const [designId, setDesignId] = useState<number | null>(null);
  const [productType, setProductType] = useState<"bra" | "brief">("bra");
  const [size, setSize] = useState("34C");
  const [quantity, setQuantity] = useState(1);
  const [channel, setChannel] = useState("Website");
  const [notes, setNotes] = useState("");
  const [fulfillment, setFulfillment] = useState<Fulfillment>("materials");
  const [orderStatus, setOrderStatus] = useState<"completed" | "partial">("completed");
  const [unfinishedOrderId, setUnfinishedOrderId] = useState<string | null>(null);
  const [inSet, setInSet] = useState(false);
  const [deductOnReturn, setDeductOnReturn] = useState(true);

  const design = designs.find((d) => d.id === designId) ?? designs[0];
  const sizes = productType === "bra" ? BRA_SIZES : INDIAN_BRIEF_SIZES;
  const chosenSize = sizes.includes(size) ? size : productType === "bra" ? "34C" : "2";
  const unfinished = orders.filter((o) => o.status === "partial");
  const recipe = design ? patternRecipe(productType, chosenSize, design, patterns) : null;
  const deductions = design && fulfillment === "materials"
    ? planDeductions(productType, chosenSize, quantity, design, materials, costSettings, patterns, { inSet })
    : [];
  const cost = deductions.reduce((sum, d) => {
    const material = materials.find((m) => m.id === d.materialId);
    return sum + d.amount * Number(material?.cost_per_unit ?? 0);
  }, 0);
  const shortfall = deductions.filter((d) => {
    const m = materials.find((x) => x.id === d.materialId);
    return !m || Number(m.quantity) < d.amount;
  });
  const readyQuantity = readyMade
    .filter((r) => r.design_id === design?.id && r.product_type === productType && r.size === chosenSize)
    .reduce((sum, r) => sum + r.quantity, 0);
  const cannotRecord = !design || record.isPending ||
    (fulfillment === "materials" && (!recipe || shortfall.length > 0)) ||
    (fulfillment === "ready" && readyQuantity < quantity);

  const pickPiece = (nextDesign: DesignRow | undefined, type: string, nextSize: string, source: Fulfillment, orderId?: string) => {
    if (nextDesign) setDesignId(nextDesign.id);
    const nextType = type === "brief" ? "brief" : "bra";
    setProductType(nextType);
    setSize(nextSize);
    setFulfillment(source);
    setOrderStatus("completed");
    setUnfinishedOrderId(source === "unfinished" ? orderId ?? null : null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const undoOrder = (orderId: string) => {
    if (!costSettings) return;
    undo.mutate(
      { orderId, designs, materials, patterns, cost: costSettings, confirm: (msg) => window.confirm(msg) },
      {
        onSuccess: (msg) => (msg ? toast.success(msg) : undefined),
        onError: (e) => toast.error((e as Error).message),
      },
    );
  };
  const undoAction = (id: string) => ({ label: "Undo", onClick: () => undoOrder(id) });

  const saveOrder = () => {
    if (!design || !costSettings) return;
    record.mutate(
      {
        design,
        productType,
        size: chosenSize,
        quantity,
        channel,
        notes: notes || (fulfillment === "unfinished" ? "Finished an unfinished piece" : fulfillment === "ready" ? "Fulfilled from ready-made stock" : ""),
        materials,
        patterns,
        cost: costSettings,
        status: fulfillment === "materials" ? orderStatus : "completed",
               fulfillment,
        inSet,
        ...(fulfillment === "unfinished" && unfinishedOrderId ? { unfinishedOrderId } : {}),
      },
      {
        onSuccess: (id) => {
          const msg = fulfillment === "ready" ? "Ready-made stock used — no materials deducted" : fulfillment === "unfinished" ? "Piece finished — no new deduction" : orderStatus === "partial" ? "Unfinished piece saved" : "Order recorded and stock updated";
          // Finishing a piece only changes its status; change it back in Order history if needed.
          toast.success(msg, fulfillment === "unfinished" ? undefined : { action: undoAction(id), duration: 10000 });
          setNotes("");
        },
        onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
      },
    );
  };

  const saveReturn = () => {
    if (!design || !costSettings) return;
    logReturned.mutate(
      { design, productType, size: chosenSize, quantity, channel, notes, deduct: deductOnReturn, materials, patterns, cost: costSettings, inSet },
      {
        onSuccess: (id) => {
          toast.success(
            `${quantity} ${chosenSize} ${productType} added to ready-made stock${deductOnReturn ? " · materials deducted" : ""}`,
            { action: undoAction(id), duration: 10000 },
          );
          setNotes("");
        },
        onError: (e) => toast.error(e.message),
      },
    );
  };

  return (
    <AppShell>
      <h1 className="mb-1 font-display text-4xl">Orders</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Make from raw stock, sell a returned piece, or finish something already cut — without deducting twice.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Record an order" emoji="✏️">
          <div className="grid gap-3 text-sm font-semibold">
            <label className="space-y-1" htmlFor="order-design">
              <span className="opacity-70">Design</span>
              <div className="flex items-center gap-2">
                <MaterialPhoto m={materials.find((m) => m.id === design?.main_fabric_id)} size="h-11 w-11" />
                <select
                  id="order-design"
                  value={design?.id ?? ""}
                  onChange={(e) => setDesignId(Number(e.target.value))}
                  className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
                >
                  {designs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
            </label>

            <div className="flex gap-2">
              {(["bra", "brief"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setProductType(t);
                    setSize(t === "bra" ? "34C" : "2");
                  }}
                  className={`flex-1 rounded-xl border-3 border-foreground px-3 py-2 capitalize transition-transform hover:-translate-y-0.5 ${productType === t ? "bg-primary text-primary-foreground" : "bg-background"}`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1" htmlFor="order-size">
                <span className="opacity-70">Indian size</span>
                <select
                  id="order-size"
                  value={chosenSize}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
                >
                  {sizes.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="space-y-1" htmlFor="order-quantity">
                <span className="opacity-70">Quantity</span>
                <input
                  id="order-quantity"
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
                />
              </label>
            </div>

            <div className="space-y-1">
              <span className="opacity-70">How are you fulfilling it?</span>
              <div className="grid gap-2 sm:grid-cols-3">
                {([
                  ["materials", "Cut new", "Uses latest chart"],
                  ["ready", "Ready-made", `${readyQuantity} available`],
                  ["unfinished", "Finish piece", "No new cutting"],
                ] as const).map(([id, label, hint]) => (
                  <button
                    key={id}
                    onClick={() => setFulfillment(id)}
                    className={`rounded-xl border-3 border-foreground px-2 py-2 text-left ${fulfillment === id ? "bg-secondary" : "bg-background"}`}
                  >
                    <span className="block text-xs font-bold">{label}</span>
                    <span className="block text-[11px] font-normal opacity-70">{hint}</span>
                  </button>
                ))}
              </div>
            </div>

            {fulfillment === "materials" ? (
              <label className="space-y-1" htmlFor="order-status">
                <span className="opacity-70">Piece status</span>
                <select
                  id="order-status"
                  value={orderStatus}
                  onChange={(e) => setOrderStatus(e.target.value as "completed" | "partial")}
                  className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
                >
                  <option value="completed">Completed</option>
                  <option value="partial">Unfinished / partial — pick it up later</option>
                </select>
              </label>
                        ) : null}

            <label className="flex items-center gap-2" htmlFor="order-in-set">
              <input
                id="order-in-set"
                type="checkbox"
                checked={inSet}
                onChange={(e) => setInSet(e.target.checked)}
                className="size-4"
              />
              <span>Part of a set — use the set packaging from Settings</span>
            </label>

            <label className="space-y-1" htmlFor="order-channel">
              <span className="opacity-70">Where from</span>
              <input
                id="order-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                placeholder="Flipkart, personal, website…"
                className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
              />
            </label>

            <label className="space-y-1" htmlFor="order-notes">
              <span className="opacity-70">Notes</span>
              <input
                id="order-notes"
                placeholder="Customer, order number, anything to remember…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
              />
            </label>

            <button
              disabled={cannotRecord || !costSettings}
              onClick={saveOrder}
              className="rounded-full border-4 border-foreground bg-primary px-4 py-2 font-display text-lg text-primary-foreground shadow-pop transition-transform hover:-translate-y-0.5 disabled:opacity-50"
            >
              {record.isPending ? "Saving…" : fulfillment === "ready" ? "Use ready-made stock" : fulfillment === "unfinished" ? "Finish & record" : orderStatus === "partial" ? "Save unfinished & deduct" : "Record & deduct"}
            </button>
            <div className="rounded-xl border-3 border-dashed border-foreground/40 p-3">
              <button
                disabled={!design || !costSettings || logReturned.isPending || (deductOnReturn && (!recipe || shortfall.length > 0))}
                onClick={saveReturn}
                className="w-full rounded-full border-3 border-foreground bg-background px-4 py-2 text-sm font-bold disabled:opacity-50"
              >
                {logReturned.isPending ? "Saving return…" : "↩ Log this as returned → ready-made stock"}
              </button>
              <label className="mt-2 flex items-start gap-2 text-xs font-normal" htmlFor="return-deduct">
                <input
                  id="return-deduct"
                  type="checkbox"
                  checked={deductOnReturn}
                  onChange={(e) => setDeductOnReturn(e.target.checked)}
                  className="mt-0.5 size-4"
                />
                <span>
                  <strong>Also deduct its materials now.</strong> Tick this when the piece was made from this stock but its order was never
                  recorded here. Untick it when its order is already in Order history: use “↩ return to ready stock” there instead.
                </span>
              </label>
            </div>
          </div>
        </Panel>

        <Panel title="What this uses" emoji="🔍">
          {fulfillment === "materials" ? (
            <>
              <p className="mb-2 text-sm">Material cost for this order: <strong>{money(cost)}</strong></p>
              <p className="mb-3 text-xs text-muted-foreground">
                Latest saved chart: {recipe ? `${recipe.pattern.id} · chart size ${recipe.chartSize}` : "not found"}. Fabric areas include {costSettings?.fabricWastagePercent ?? 10}% cutting wastage.
              </p>
              {!recipe ? (
                <p className="mb-3 rounded-xl border-3 border-foreground bg-destructive px-3 py-2 text-sm font-bold text-destructive-foreground">
                  No saved chart for {productType} size {chosenSize}. Sync Patterns first; no fabric will be guessed.
                </p>
              ) : null}
              {shortfall.length > 0 ? (
                <p className="mb-3 rounded-xl border-3 border-foreground bg-destructive px-3 py-2 text-sm font-bold text-destructive-foreground">
                  Not enough {shortfall.map((s) => s.label).join(", ")} for this order.
                </p>
              ) : null}
              <ul className="space-y-1 text-sm">
                {deductions.map((d, index) => {
                  const m = materials.find((x) => x.id === d.materialId);
                  return (
                    <li key={`${d.materialId}-${d.label}-${index}`} className="flex items-center justify-between gap-2 rounded-lg border-3 border-foreground bg-background px-3 py-1">
                      <span className="flex items-center gap-2">
                        <MaterialPhoto m={m} size="h-7 w-7" />
                        <span>{d.label} <span className="text-muted-foreground">({m?.name ?? "not linked"})</span></span>
                      </span>
                      <span className="whitespace-nowrap font-semibold">−{d.amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })} {UNIT_LABEL[m?.unit ?? "count"]}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <div className="rounded-xl border-3 border-foreground bg-background p-4 text-sm">
              <strong>No raw materials will be deducted.</strong>
              <p className="mt-1 text-muted-foreground">
                {fulfillment === "ready" ? `${readyQuantity} ready-made ${chosenSize} ${productType}(s) are available for ${design?.name}.` : "This piece was already cut when it became unfinished; completing it only updates its status."}
              </p>
            </div>
          )}
        </Panel>

        <Panel title="Ready-made stock" emoji="📦">
          {readyMade.length === 0 ? (
            <p className="text-sm text-muted-foreground">No returned pieces in stock yet. Use “Log this as returned” above to add one.</p>
          ) : (
            <div className="max-h-80 overflow-auto rounded-xl border-3 border-foreground bg-background">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-secondary font-display text-xs">
                  <tr><th className="p-2">Design</th><th>Piece</th><th>Size</th><th>Available</th><th /></tr>
                </thead>
                <tbody>
                  {readyMade.map((r) => (
                    <tr key={r.id} className="border-t-2 border-foreground/20">
                      <td className="p-2 font-semibold">{r.design_name}</td>
                      <td className="capitalize">{r.product_type}</td>
                      <td className="font-bold">{r.size}</td>
                      <td><span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold">× {r.quantity}</span></td>
                      <td className="p-2 text-right"><button onClick={() => pickPiece(designs.find((d) => d.id === r.design_id), r.product_type, r.size, "ready")} className="rounded-full border-2 border-foreground bg-secondary px-2 py-1 text-xs font-bold">Sell this</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Unfinished pieces" emoji="🧵">
          {unfinished.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing half-made right now.</p>
          ) : (
            <div className="max-h-80 overflow-auto rounded-xl border-3 border-foreground bg-background">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-secondary font-display text-xs">
                  <tr><th className="p-2">Design</th><th>Piece</th><th>Size</th><th>Quantity</th><th /></tr>
                </thead>
                <tbody>
                  {unfinished.map((o) => (
                    <tr key={o.id} className="border-t-2 border-foreground/20">
                      <td className="p-2 font-semibold">{o.design_name}</td>
                      <td className="capitalize">{o.product_type}</td>
                      <td className="font-bold">{o.size}</td>
                      <td>× {o.quantity}</td>
                      <td className="p-2 text-right"><button onClick={() => pickPiece(designs.find((x) => x.id === o.design_id), o.product_type, o.size, "unfinished", o.id)} className="rounded-full border-2 border-foreground bg-secondary px-2 py-1 text-xs font-bold">Finish this</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">Finishing creates a completed order and deducts no fabric again.</p>
        </Panel>
      </div>

      <Panel title="Order history" emoji="📜" className="mt-6">
        {orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="font-display">
                <tr><th className="py-2">When</th><th>Design</th><th>Piece</th><th>Qty</th><th>From</th><th>Status</th><th>Notes</th><th>Main fabric used</th><th /></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t-2 border-foreground/20">
                    <td className="py-2">{new Date(o.created_at).toLocaleString()}</td>
                    <td>{o.design_name}</td>
                    <td className="capitalize">{o.product_type} {o.size}</td>
                    <td>{o.quantity}</td>
                    <td>{o.channel}</td>
                    <td>
                      <select
                        aria-label={`Status for ${o.design_name} ${o.size}`}
                        value={o.status ?? "completed"}
                        disabled={o.status === "returned" || markReturned.isPending}
                        onChange={(e) => {
                          const next = e.target.value;
                          if (next === "returned") {
                            markReturned.mutate(o.id, {
                              onSuccess: () => toast.success("Returned pieces added to ready-made stock"),
                              onError: (err) => toast.error(err.message),
                            });
                          } else {
                            updateOrder.mutate(
                              { id: o.id, patch: { status: next } },
                              { onSuccess: () => toast.success(next === "completed" ? "Piece finished — no new deduction" : "Status updated") },
                            );
                          }
                        }}
                        className="rounded-lg border-3 border-foreground bg-card px-1 py-0.5 text-xs font-semibold disabled:opacity-70"
                      >
                        <option value="completed">✓ completed</option>
                        <option value="partial">🧵 partial</option>
                        {o.status === "completed" ? <option value="returned">↩ return to ready stock</option> : null}
                        {o.status === "returned" ? <option value="returned">↩ returned · in ready stock</option> : null}
                      </select>
                    </td>
                    <td className="min-w-48 py-1 pr-2"><NoteCell order={o} /></td>
                    <td>{Number(o.fabric_used).toLocaleString("en-IN", { maximumFractionDigits: 2 })} cm²</td>
                    <td className="py-1 text-right">
                      <button
                        onClick={() => undoOrder(o.id)}
                        disabled={undo.isPending || !costSettings}
                        title={o.status === "returned" ? "Undo this return" : "Delete this order and put its stock back"}
                        className="whitespace-nowrap rounded-lg border-2 border-foreground bg-background px-2 py-1 text-xs font-bold disabled:opacity-50"
                      >
                        ↶ Undo
                      </button>
                    </td>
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

/** Notes in Order history: edit in place, saved when you leave the box. */
function NoteCell({ order }: { order: OrderRow }) {
  const update = useUpdateOrder();
  const saved = order.notes ?? "";
  const [value, setValue] = useState(saved);
  useEffect(() => setValue(saved), [saved]);
  return (
    <input
      aria-label={`Notes for ${order.design_name} ${order.size}`}
      value={value}
      title={value}
      placeholder="Add a note"
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      onBlur={() => {
        if (value.trim() === saved.trim()) return;
        update.mutate(
          { id: order.id, patch: { notes: value.trim() } },
          { onSuccess: () => toast.success("Note saved"), onError: (e) => toast.error((e as Error).message) },
        );
      }}
      className="w-full rounded-md border-2 border-foreground/30 bg-background px-2 py-1 text-xs focus:border-foreground"
    />
  );
}
