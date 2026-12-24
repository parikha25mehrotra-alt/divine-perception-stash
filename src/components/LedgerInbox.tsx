import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Panel } from "@/components/AppShell";
import { MaterialPicker } from "@/components/MaterialPicker";
import { useMaterials, type MaterialRow } from "@/lib/inventory-store";
import {
  LEDGER_URL,
  addFromLedger,
  listLedgerInbox,
  type InboxPart,
  type LedgerItem,
} from "@/lib/ledger-inbox.functions";

type Unit = "cm" | "cm2" | "count";

const CATEGORIES: { key: string; label: string; unit: Unit }[] = [
  { key: "main_fabric", label: "Main fabric", unit: "cm2" },
  { key: "inner_fabric", label: "Inner fabric", unit: "cm2" },
  { key: "closure_fabric", label: "Closure fabric", unit: "cm2" },
  { key: "band_fabric", label: "Band fabric", unit: "cm2" },
  { key: "foldover_elastic", label: "Foldover elastic", unit: "cm" },
  { key: "band_elastic", label: "Band elastic", unit: "cm" },
  { key: "thread", label: "Thread", unit: "count" },
  { key: "hooks", label: "Hooks", unit: "count" },
  { key: "eyes", label: "Eyes", unit: "count" },
  { key: "rings", label: "Rings", unit: "count" },
  { key: "sliders", label: "Sliders", unit: "count" },
  { key: "sticker_bra", label: "Bra size sticker", unit: "count" },
  { key: "sticker_brief", label: "Brief size sticker", unit: "count" },
  { key: "fabric_label", label: "Fabric label", unit: "count" },
  { key: "packaging_bag", label: "Packaging bag", unit: "count" },
  { key: "courier_bag", label: "Courier bag", unit: "count" },
  { key: "box", label: "Box", unit: "count" },
];
const unitOf = (cat: string): Unit => CATEGORIES.find((c) => c.key === cat)?.unit ?? "count";
const round2 = (n: number) => Math.round(n * 100) / 100;

function guessCategory(it: LedgerItem): string {
  const t = `${it.name} ${it.color ?? ""}`.toLowerCase();
  if (/\bbags?\b/.test(t)) return t.includes("courier") ? "courier_bag" : "packaging_bag";
  if (/\bbox(es)?\b/.test(t)) return "box";
  if (it.category === "elastic" || /elastic/.test(t)) return /fold/.test(t) ? "foldover_elastic" : "band_elastic";
  if (/\bhooks?\b/.test(t)) return "hooks";
  if (/\beyes?\b/.test(t)) return "eyes";
  if (/\brings?\b/.test(t)) return "rings";
  if (/slider/.test(t)) return "sliders";
  if (/thread/.test(t)) return "thread";
  if (/sticker/.test(t)) return t.includes("brief") ? "sticker_brief" : "sticker_bra";
  if (/label/.test(t)) return "fabric_label";
  if (/lining|inner/.test(t)) return "inner_fabric";
  return "main_fabric";
}

/** What the Ledger bought: metres when a length is known, else its own quantity. */
const baseQty = (it: LedgerItem) => (it.length_m != null ? Number(it.length_m) : it.quantity);
const baseUnit = (it: LedgerItem) => (it.length_m != null ? "m" : it.unit);

function toStock(it: LedgerItem, share: number, unit: Unit, widthCm: number) {
  const metres = baseUnit(it) === "m";
  if (unit === "cm2") return metres ? round2(share * 100 * widthCm) : 0;
  if (unit === "cm") return metres ? round2(share * 100) : 0;
  return share;
}

type Part = { category: string; target: number | null; isNew: boolean; name: string; share: string };

function ItemRow({ it, materials, onDone }: { it: LedgerItem; materials: MaterialRow[]; onDone: () => void }) {
  const add = useServerFn(addFromLedger);
  const last = it.last_sent_to ? materials.find((m) => m.id === it.last_sent_to) : undefined;
  const firstCat = last?.category ?? guessCategory(it);
  const [parts, setParts] = useState<Part[]>([
    { category: firstCat, target: last?.id ?? null, isNew: false, name: it.name, share: String(baseQty(it)) },
  ]);
  const [width, setWidth] = useState(it.width_cm ? String(it.width_cm) : "");
  const [busy, setBusy] = useState(false);

  const set = (i: number, patch: Partial<Part>) =>
    setParts((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  const totalShare = parts.reduce((s, p) => s + (Number(p.share) || 0), 0);

  function plan(): { req: InboxPart[]; problem: string | null } {
    const req: InboxPart[] = [];
    if (totalShare > baseQty(it) + 1e-9) return { req, problem: `Parts add up to more than ${baseQty(it)} ${baseUnit(it)}` };
    for (const p of parts) {
      const target = p.isNew ? undefined : materials.find((m) => m.id === p.target);
      const unit: Unit = p.isNew ? unitOf(p.category) : ((target?.unit as Unit) ?? unitOf(p.category));
      const w = Number(width) || Number(target?.width_cm) || 0;
      const share = Number(p.share) || 0;
      const amount = toStock(it, share, unit, w);
      const paid = totalShare > 0 ? round2((it.total_cost * share) / totalShare) : 0;
      if (!p.isNew && !target) return { req, problem: "Choose where it goes" };
      if (p.isNew && !p.name.trim()) return { req, problem: "Name the new material" };
      if (unit === "cm2" && w <= 0) return { req, problem: "Add the roll width" };
      if (amount <= 0)
        return { req, problem: unit === "count" ? "Quantity is 0" : `Needs a length in metres (this is in ${baseUnit(it)})` };
      req.push(
        p.isNew
          ? {
              mode: "new",
              name: p.name.trim(),
              category: p.category,
              unit,
              amount,
              paid_inr: paid,
              width_cm: unit === "cm2" ? w : null,
              supplier_name: it.supplier ?? "",
              is_undyed: /undyed|rfd|off.?white/i.test(`${it.name} ${it.color ?? ""}`),
            }
          : { mode: "add_stock", material_id: target!.id, amount, paid_inr: paid, width_cm: w > 0 ? w : null },
      );
    }
    return { req, problem: null };
  }

  const { req, problem } = plan();
  const needsWidth = parts.some((p) => {
    const t = materials.find((m) => m.id === p.target);
    return (p.isNew ? unitOf(p.category) : (t?.unit ?? unitOf(p.category))) === "cm2";
  });

  async function submit() {
    setBusy(true);
    try {
            const r = await add({ data: { ledger_material_id: it.id, parts: req, image_url: it.image_url ?? null } });
      if (r.error) toast.error(r.error);
      else toast.success(`${it.name}: added to ${r.sent.map((s) => s.name).join(", ")}`);
      if (r.ledgerNote) toast.warning(r.ledgerNote);
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="space-y-2 border-b border-foreground/20 py-3">
           <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {it.image_url ? (
          <img
            src={it.image_url}
            alt={it.name}
            loading="lazy"
            className="h-10 w-10 self-center rounded-lg border-4 border-foreground bg-white object-cover"
          />
        ) : null}
        {it.image_url ? (
          <img
            src={it.image_url}
            alt={it.name}
            loading="lazy"
            className="h-10 w-10 self-center rounded-lg border-4 border-foreground bg-white object-cover"
          />
        ) : null}
        <strong>{it.name}</strong>
        {it.color ? <span className="text-xs">{it.color}</span> : null}
        <span className="text-xs text-muted-foreground">
          {[it.supplier, it.invoice_number ? `#${it.invoice_number}` : null, it.date?.slice(0, 10)]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <span className="ml-auto text-sm font-semibold">
          {baseQty(it)} {baseUnit(it)} · ₹{it.total_cost.toLocaleString()}
        </span>
      </div>

      {parts.map((p, i) => (
        <div key={i} className="grid items-start gap-2 sm:grid-cols-[10rem_1fr_6rem_auto]">
          <select
            aria-label="Type"
            value={p.category}
            onChange={(e) => set(i, { category: e.target.value, target: null })}
            className="rounded-md border-2 border-foreground bg-background px-2 py-1.5 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>
          {p.isNew ? (
            <input
              value={p.name}
              onChange={(e) => set(i, { name: e.target.value })}
              placeholder="New material name"
              className="rounded-md border-2 border-foreground bg-background px-2 py-1.5 text-sm"
            />
          ) : (
            <MaterialPicker
              materials={materials}
              categories={[p.category]}
              value={p.target}
              onChange={(id) => set(i, { target: id })}
              emptyLabel="— choose where it goes —"
              ariaLabel={`${it.name} destination`}
            />
          )}
          {parts.length > 1 ? (
            <input
              type="number"
              step="any"
              min="0"
              value={p.share}
              onChange={(e) => set(i, { share: e.target.value })}
              aria-label={`Part ${i + 1} amount in ${baseUnit(it)}`}
              title={`How much of the ${baseQty(it)} ${baseUnit(it)} goes here`}
              className="rounded-md border-2 border-foreground bg-background px-2 py-1.5 text-sm"
            />
          ) : (
            <span />
          )}
          <label className="flex items-center gap-1 pt-1.5 text-xs font-semibold">
            <input type="checkbox" checked={p.isNew} onChange={(e) => set(i, { isNew: e.target.checked })} />
            New
            {parts.length > 1 ? (
              <button
                type="button"
                onClick={() => setParts((ps) => ps.filter((_, j) => j !== i))}
                className="ml-2 text-destructive"
                aria-label="Remove part"
              >
                ✕
              </button>
            ) : null}
          </label>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() =>
            setParts((ps) => [
              ...ps.map((p, j) => (j === 0 && ps.length === 1 ? { ...p, share: "" } : p)),
              { category: ps[0]?.category ?? firstCat, target: null, isNew: false, name: it.name, share: "" },
            ])
          }
          className="text-xs font-semibold underline"
        >
          ✂️ Split
        </button>
        {needsWidth ? (
          <label className="flex items-center gap-1 text-xs font-semibold">
            Roll width
            <input
              type="number"
              step="any"
              min="0"
              value={width}
              onChange={(e) => setWidth(e.target.value)}
              className="w-20 rounded-md border-2 border-foreground bg-background px-2 py-1 text-sm"
            />
            cm
          </label>
        ) : null}
        {problem ? <span className="text-xs text-destructive">{problem}</span> : null}
        <button
          type="button"
          onClick={submit}
          disabled={busy || problem !== null}
          className="ml-auto rounded-md border-2 border-foreground bg-primary px-4 py-1.5 text-sm font-bold text-primary-foreground shadow-pop-sm disabled:opacity-50"
        >
          {busy ? "Adding…" : "Add to stock"}
        </button>
      </div>
    </li>
  );
}

export function LedgerInbox() {
  const list = useServerFn(listLedgerInbox);
  const qc = useQueryClient();
  const { data: materials = [] } = useMaterials();
  const inbox = useQuery({ queryKey: ["ledger_inbox"], queryFn: () => list(), staleTime: 30_000 });
  const items = inbox.data ?? [];

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["ledger_inbox"] });
    qc.invalidateQueries({ queryKey: ["materials"] });
    qc.invalidateQueries({ queryKey: ["ledger_transfers"] });
  };

  return (
    <Panel title={`Waiting in the Ledger${items.length ? ` (${items.length})` : ""}`} emoji="📥" className="mb-6">
      <div className="mb-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <span>Items you ticked "for stash" in the Ledger that haven't reached Stock Pop yet.</span>
        <button type="button" onClick={refresh} className="ml-auto text-xs font-semibold underline">
          ↻ Refresh
        </button>
        <a href={`${LEDGER_URL}/materials`} target="_blank" rel="noreferrer" className="text-xs font-semibold underline">
          Open Ledger ↗
        </a>
      </div>
      {inbox.isLoading ? (
        <p className="text-sm">Checking the Ledger…</p>
      ) : inbox.isError ? (
        <p className="text-sm text-destructive">{(inbox.error as Error).message}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">All caught up — nothing waiting.</p>
      ) : (
        <ul>
          {items.map((it) => (
            <ItemRow key={it.id} it={it} materials={materials} onDone={refresh} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
