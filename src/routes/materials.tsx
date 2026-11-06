import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  colourFamily,
  costFromDisplay,
  costToDisplay,
  displayUnit,
  fromDisplay,
  toDisplay,
  type LengthScale,
} from "@/lib/units";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/AppShell";
import categoryIcons from "@/assets/category-icons.png";
import {
  CATEGORY_LABELS,
  SHELVES,
  UNIT_LABEL,
  categoryLabel,
  isLow,
  money,
  shelfOf,
  stockValue,
  useCreateMaterial,
  useDeleteMaterial,
  useDesigns,
  useDyeMaterial,
  useMaterials,
  useUpdateMaterial,
  usedMaterialIds,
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
  const create = useCreateMaterial();
  const remove = useDeleteMaterial();
  const { data: designs = [] } = useDesigns();
  const [query, setQuery] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [spareOnly, setSpareOnly] = useState(false);
  const [view, setView] = useState<"cards" | "list">("list");
  const [adding, setAdding] = useState(false);
  const [scale, setScaleState] = useState<LengthScale>("cm");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [colourFilter, setColourFilter] = useState<string>("all");
  const [sort, setSort] = useState<"name" | "stock" | "low">("name");
  useEffect(() => {
    const v = window.localStorage.getItem("dp-scale");
    if (v === "m" || v === "cm") setScaleState(v);
  }, []);
  const setScale = (v: LengthScale) => {
    setScaleState(v);
    window.localStorage.setItem("dp-scale", v);
  };
  const shelf: ShelfId = search.shelf ?? "fabric";

  const usedIds = useMemo(() => usedMaterialIds(designs), [designs]);

  const allCategories = useMemo(
    () => [...new Set([...Object.keys(CATEGORY_LABELS), ...materials.map((m) => m.category)])].sort(),
    [materials],
  );

  const shelfItems = useMemo(
    () => materials.filter((m) => shelfOf(m.category) === shelf),
    [materials, shelf],
  );

  useEffect(() => {
    setTypeFilter("all");
    setColourFilter("all");
  }, [shelf]);
  const shelfTypes = useMemo(() => [...new Set(shelfItems.map((m) => m.category))].sort(), [shelfItems]);
  const shelfColours = useMemo(
    () =>
      [...new Set(shelfItems.filter((m) => typeFilter === "all" || m.category === typeFilter).map((m) => colourFamily(m.name)))].sort(
        (a, b) => a.localeCompare(b),
      ),
    [shelfItems, typeFilter],
  );

  const filtered = shelfItems.filter((m) => {
    if (typeFilter !== "all" && m.category !== typeFilter) return false;
    if (colourFilter !== "all" && colourFamily(m.name) !== colourFilter) return false;
    if (lowOnly && !isLow(m)) return false;
    if (spareOnly && usedIds.has(m.id)) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      categoryLabel(m.category).toLowerCase().includes(q) ||
      m.supplier_name.toLowerCase().includes(q)
    );
  });
  const visible = [...filtered].sort((a, b) => {
    if (sort === "stock") return a.quantity - b.quantity;
    if (sort === "low") return Number(isLow(b)) - Number(isLow(a)) || a.name.localeCompare(b.name, undefined, { numeric: true });
    return a.name.localeCompare(b.name, undefined, { numeric: true });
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

  function del(m: MaterialRow) {
    if (!confirm(`Delete “${m.name}” for good?`)) return;
    remove.mutate(m.id, { onSuccess: () => toast.success(`${m.name} deleted`) });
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
          onClick={() => setAdding((v) => !v)}
          className="rounded-full border-4 border-foreground bg-primary px-4 py-2 font-semibold text-primary-foreground shadow-pop-sm transition-transform hover:-translate-y-0.5"
        >
          {adding ? "Close" : "＋ Add material"}
        </button>
      </div>

      {adding ? (
        <AddMaterialForm
          categories={allCategories}
          defaultCategory={SHELVES.find((s) => s.id === shelf)?.categories[0] ?? ""}
          onCancel={() => setAdding(false)}
          onCreate={(row) =>
            create.mutate(row, {
              onSuccess: () => {
                toast.success(`${row.name} added`);
                setAdding(false);
                navigate({ search: { shelf: shelfOf(row.category) } });
              },
              onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
            })
          }
        />
      ) : null}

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

      {shelfColours.length > 1 ? (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase opacity-70">Colour</span>
          {["all", ...shelfColours].map((c) => {
            const sw = c === "all" ? null : shelfItems.find((m) => colourFamily(m.name) === c && m.color_hex)?.color_hex;
            return (
              <button
                key={c}
                onClick={() => setColourFilter(c)}
                className={`rounded-full border-3 border-foreground px-3 py-1 text-xs font-bold transition-transform hover:-translate-y-0.5 inline-flex items-center gap-1 ${colourFilter === c ? "bg-secondary" : "bg-card"}`}
              >
                {sw ? <span className="h-3 w-3 rounded-full border-2 border-foreground" style={{ backgroundColor: sw }} /> : null}
                {c === "all" ? "All colours" : c}
              </button>
            );
          })}
        </div>
      ) : null}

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
        <label className="flex cursor-pointer items-center gap-2 rounded-full border-4 border-foreground bg-card px-4 py-2 text-sm font-semibold">
          <input type="checkbox" checked={spareOnly} onChange={(e) => setSpareOnly(e.target.checked)} />
          Not used in any design
        </label>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as "name" | "stock" | "low")}
          aria-label="Sort"
          className="rounded-full border-4 border-foreground bg-card px-3 py-2 text-sm font-semibold"
        >
          <option value="name">Sort: name</option>
          <option value="stock">Sort: least stock first</option>
          <option value="low">Sort: low stock first</option>
        </select>
        <div className="flex overflow-hidden rounded-full border-4 border-foreground bg-card text-sm font-bold" role="group" aria-label="Units">
          {(["cm", "m"] as const).map((u) => (
            <button key={u} onClick={() => setScale(u)} className={`px-4 py-2 ${u === "m" ? "border-l-4 border-foreground" : ""} ${scale === u ? "bg-accent" : ""}`}>
              {u === "cm" ? "cm / cm²" : "m / m²"}
            </button>
          ))}
        </div>
        <div className="flex overflow-hidden rounded-full border-4 border-foreground bg-card text-sm font-bold">
          <button
            onClick={() => setView("list")}
            className={`px-4 py-2 ${view === "list" ? "bg-secondary" : ""}`}
          >
            ☰ List
          </button>
          <button
            onClick={() => setView("cards")}
            className={`border-l-4 border-foreground px-4 py-2 ${view === "cards" ? "bg-secondary" : ""}`}
          >
            ▦ Cards
          </button>
        </div>
      </div>

      {isLoading ? (
        <Panel>
          <p className="text-sm text-muted-foreground">Loading your stock…</p>
        </Panel>
      ) : view === "list" ? (
        <Panel>
          <MaterialList
            items={visible}
            scale={scale}
            categories={allCategories}
            types={shelfTypes}
            typeFilter={typeFilter}
            onTypeFilter={(t) => {
              setTypeFilter(t);
              setColourFilter("all");
            }}
            onSave={(m, patch) =>
              update.mutate({ id: m.id, patch }, { onSuccess: () => toast.success(`${m.name} updated`) })
            }
            onDelete={del}
          />
        </Panel>
      ) : (
        <div className="space-y-6">
          {grouped.map(([category, items]) => (
            <Panel key={category} title={categoryLabel(category)} emoji="•">
              <div className="grid gap-3 md:grid-cols-2">
                {items.map((m) => (
                  <MaterialCard
                    key={m.id}
                    material={m}
                    scale={scale}
                    categories={allCategories}
                    onDelete={() => del(m)}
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

/* ── List view ───────────────────────────────────────────────────────────── */

function MaterialList({
  items,
  scale,
  categories,
  types,
  typeFilter,
  onTypeFilter,
  onSave,
  onDelete,
}: {
  items: MaterialRow[];
  scale: LengthScale;
  categories: string[];
  types: string[];
  typeFilter: string;
  onTypeFilter: (t: string) => void;
  onSave: (m: MaterialRow, patch: Partial<MaterialRow>) => void;
  onDelete: (m: MaterialRow) => void;
}) {
  if (items.length === 0 && typeFilter === "all") return <p className="text-sm text-muted-foreground">Nothing matches that search.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[52rem] text-sm">
        <thead>
          <tr className="border-b-4 border-foreground text-left font-display">
            <th className="py-2 pr-2">Colour / name</th>
            <th className="py-2 pr-2">
              {types.length > 1 ? (
                <select
                  value={typeFilter}
                  onChange={(e) => onTypeFilter(e.target.value)}
                  aria-label="Filter by type"
                  className="rounded-lg border-3 border-foreground bg-card px-1 py-0.5 font-sans text-xs font-bold"
                >
                  <option value="all">Type: all</option>
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {categoryLabel(t)}
                    </option>
                  ))}
                </select>
              ) : (
                "Type"
              )}
            </th>
            <th className="py-2 pr-2">In stock</th>
            <th className="py-2 pr-2">Width cm</th>
            <th className="py-2 pr-2">Alert at</th>
            <th className="py-2 pr-2">₹ per unit</th>
            <th className="py-2 pr-2">Value</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {items.map((m) => (
            <ListRow key={m.id} m={m} scale={scale} categories={categories} onSave={onSave} onDelete={onDelete} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ListRow({
  m,
  scale,
  categories,
  onSave,
  onDelete,
}: {
  m: MaterialRow;
  scale: LengthScale;
  categories: string[];
  onSave: (m: MaterialRow, patch: Partial<MaterialRow>) => void;
  onDelete: (m: MaterialRow) => void;
}) {
  const u = m.unit;
  const W = m.width_cm;
  const [name, setName] = useState(m.name);
  const [hex, setHex] = useState(m.color_hex ?? "");
  const [qty, setQty] = useState(toDisplay(m.quantity, u, scale, W));
  const [width, setWidth] = useState(m.width_cm == null ? "" : String(m.width_cm));
  const [threshold, setThreshold] = useState(toDisplay(m.low_stock_threshold, u, scale, W));
  const [cost, setCost] = useState(costToDisplay(m.cost_per_unit, u, scale, W));
  useEffect(() => {
    setQty(toDisplay(m.quantity, u, scale, W));
    setThreshold(toDisplay(m.low_stock_threshold, u, scale, W));
    setCost(costToDisplay(m.cost_per_unit, u, scale, W));
  }, [scale, m.quantity, m.low_stock_threshold, m.cost_per_unit, u]);
  useEffect(() => {
    setName(m.name);
    setHex(m.color_hex ?? "");
  }, [m.name, m.color_hex]);
  const isFabric = u === "cm2";
  const widthNum = isFabric && width.trim() !== "" ? Number(width) : null;
  const dirty =
    name.trim() !== m.name ||
    hex !== (m.color_hex ?? "") ||
    qty !== toDisplay(m.quantity, u, scale, W) ||
    threshold !== toDisplay(m.low_stock_threshold, u, scale, W) ||
    cost !== costToDisplay(m.cost_per_unit, u, scale, W) ||
    (isFabric && (m.width_cm ?? null) !== widthNum);
  const low = isLow(m);
  const cell = "w-24 rounded-lg border-3 border-foreground bg-card px-2 py-1";
  const unitText = displayUnit(u, scale, W);

  return (
    <tr className={`border-b-2 border-foreground/20 ${low ? "bg-destructive/10" : ""}`}>
      <td className="py-2 pr-2 font-semibold">
        <div className="flex items-center gap-2">
          {hex ? (
            <input
              type="color"
              value={hex}
              onChange={(e) => setHex(e.target.value)}
              aria-label={`Colour swatch for ${m.name}`}
              className="h-6 w-6 shrink-0 cursor-pointer rounded-full border-2 border-foreground bg-card p-0"
            />
          ) : null}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label={`Name of ${m.name}`}
            className="w-36 rounded-lg border-3 border-transparent bg-transparent px-1 py-0.5 font-semibold hover:border-foreground/30 focus:border-foreground focus:bg-card"
          />
        </div>
        <span className="block pl-1 text-xs font-normal text-muted-foreground">
          {low ? <span className="mr-1 rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold text-destructive-foreground">low</span> : null}
          {m.is_undyed ? <span className="mr-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold">undyed</span> : null}
          {m.supplier_name || "No supplier"}
        </span>
      </td>
      <td className="py-2 pr-2">
{categoryLabel(m.category)}
      </td>
      <td className="py-2 pr-2 whitespace-nowrap">
        <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" className={cell} />
        <span className="ml-1 text-xs text-muted-foreground">{unitText}</span>
      </td>
      <td className="py-2 pr-2">
        {isFabric ? (
          <input
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            inputMode="decimal"
            placeholder="—"
            aria-label={`Roll width of ${m.name} in cm`}
            className={`${cell} w-16`}
          />
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </td>
      <td className="py-2 pr-2">
        <input value={threshold} onChange={(e) => setThreshold(e.target.value)} inputMode="decimal" className={cell} />
      </td>
      <td className="py-2 pr-2 whitespace-nowrap">
        <input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" className={cell} />
        <span className="ml-1 text-xs text-muted-foreground">/{unitText}</span>
      </td>
      <td className="py-2 pr-2 text-xs">{money(Number(m.quantity) * Number(m.cost_per_unit))}</td>
      <td className="py-2 text-right whitespace-nowrap">
        <button
          disabled={!dirty}
          onClick={() =>
            onSave(m, {
              name: name.trim() || m.name,
              color_hex: hex || null,
              quantity: fromDisplay(qty, u, scale, W),
              low_stock_threshold: fromDisplay(threshold, u, scale, W),
              cost_per_unit: costFromDisplay(cost, u, scale, W),
              ...(isFabric ? { width_cm: widthNum } : {}),
            })
          }
          className="rounded-full border-3 border-foreground bg-primary px-3 py-1 text-xs font-bold text-primary-foreground disabled:opacity-40"
        >
          Save
        </button>
        <RestockButton m={m} scale={scale} onSave={(patch) => onSave(m, patch)} />
        {m.is_undyed ? <DyeButton from={m} /> : null}
        <button
          onClick={() => onDelete(m)}
          className="ml-2 rounded-full border-3 border-foreground bg-card px-2 py-1 text-xs font-bold"
          aria-label={`Delete ${m.name}`}
        >
          🗑
        </button>
      </td>
    </tr>
  );
}

/* ── Buy more stock: fabrics by length in metres, others by count ───────── */

function RestockButton({
  m,
  onSave,
  scale = "m",
}: {
  m: MaterialRow;
  onSave: (patch: Partial<MaterialRow>) => void;
  scale?: LengthScale;
}) {
  const [open, setOpen] = useState(false);
  const isFabric = m.unit === "cm2";
  const W = m.width_cm;
  const [width, setWidth] = useState(m.width_cm == null ? "" : String(m.width_cm));
  const [amount, setAmount] = useState("");
  const [price, setPrice] = useState("");

  const w = Number(width) || 0;
  const amt = Number(amount) || 0;
  // Fabric rolls are bought as length: cm² = width(cm) × length(cm).
  const lenCm = scale === "m" ? amt * 100 : amt;
  const add = isFabric ? w * lenCm : m.unit === "cm" ? lenCm : amt;
  const newQty = Number(m.quantity) + add;
  const cpu =
    add > 0 && Number(price) > 0
      ? (Number(m.quantity) * Number(m.cost_per_unit) + Number(price)) / newQty
      : Number(m.cost_per_unit);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-full border-3 border-foreground bg-accent px-2 py-1 text-xs font-bold"
      >
        🛒 Stock
      </button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-1 rounded-full border-3 border-foreground bg-card px-2 py-1 text-xs">
      {isFabric ? (
        <>
          <input
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            inputMode="decimal"
            placeholder="width cm"
            aria-label={`Roll width of ${m.name} in cm`}
            className="w-20 rounded border-2 border-foreground bg-card px-1 py-0.5"
          />
          <span>×</span>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            placeholder={`length ${scale}`}
            aria-label={`Length of ${m.name} bought in ${scale}`}
            className="w-20 rounded border-2 border-foreground bg-card px-1 py-0.5"
          />
        </>
      ) : (
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="decimal"
          placeholder={`add ${m.unit === "cm" ? scale : (UNIT_LABEL[m.unit] ?? m.unit)}`}
          aria-label={`Units of ${m.name} bought`}
          className="w-20 rounded border-2 border-foreground bg-card px-1 py-0.5"
        />
      )}
      <input
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        inputMode="decimal"
        placeholder="₹ paid"
        aria-label={`Total paid for ${m.name}`}
        className="w-16 rounded border-2 border-foreground bg-card px-1 py-0.5"
      />
      <button
        disabled={!(add > 0)}
        onClick={() => {
          onSave({
            quantity: newQty,
            cost_per_unit: cpu,
            ...(isFabric && w > 0 ? { width_cm: w } : {}),
          });
          setOpen(false);
          setAmount("");
          setPrice("");
        }}
        className="rounded-full bg-primary px-2 py-0.5 font-bold text-primary-foreground disabled:opacity-40"
      >
        +{add > 0 ? toDisplay(add, m.unit, scale, W) : "…"} {displayUnit(m.unit, scale, W)}
      </button>
      <button onClick={() => setOpen(false)} className="font-bold">
        ✕
      </button>
    </span>
  );
}

/* ── Dye undyed fabric into a colour ─────────────────────────────────────── */

function DyeButton({ from }: { from: MaterialRow }) {
  const { data: materials = [] } = useMaterials();
  const dye = useDyeMaterial();
  const [open, setOpen] = useState(false);
  const [toId, setToId] = useState<number | "">("");
  const [amount, setAmount] = useState("");
  const targets = materials.filter((m) => m.id !== from.id && !m.is_undyed && m.unit === from.unit);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mr-2 rounded-full border-3 border-foreground bg-secondary px-2 py-1 text-xs font-bold"
      >
        🎨 Dye
      </button>
    );
  }
  return (
    <span className="mr-2 inline-flex items-center gap-1 rounded-full border-3 border-foreground bg-card px-2 py-1 text-xs">
      <select
        value={toId}
        onChange={(e) => setToId(e.target.value ? Number(e.target.value) : "")}
        className="max-w-32 rounded border-2 border-foreground bg-card px-1 py-0.5"
      >
        <option value="">Into…</option>
        {targets.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
      <input
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        inputMode="decimal"
        placeholder={UNIT_LABEL[from.unit] ?? from.unit}
        className="w-16 rounded border-2 border-foreground bg-card px-1 py-0.5"
      />
      <button
        disabled={!toId || !(Number(amount) > 0) || dye.isPending}
        onClick={() =>
          dye.mutate(
            { fromId: from.id, toId: Number(toId), amount: Number(amount), materials },
            {
              onSuccess: () => {
                toast.success(`Dyed ${amount} into ${targets.find((t) => t.id === Number(toId))?.name}`);
                setOpen(false);
                setAmount("");
              },
              onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
            },
          )
        }
        className="rounded-full bg-primary px-2 py-0.5 font-bold text-primary-foreground disabled:opacity-40"
      >
        Go
      </button>
      <button onClick={() => setOpen(false)} className="font-bold">
        ✕
      </button>
    </span>
  );
}

/* ── Add form ────────────────────────────────────────────────────────────── */

function AddMaterialForm({
  categories,
  defaultCategory,
  onCreate,
  onCancel,
}: {
  categories: string[];
  defaultCategory: string;
  onCreate: (row: Omit<MaterialRow, "id">) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState(defaultCategory || "main_fabric");
  const [newCategory, setNewCategory] = useState("");
  const [unit, setUnit] = useState("cm2");
  const [quantity, setQuantity] = useState("0");
  const [threshold, setThreshold] = useState("0");
  const [cost, setCost] = useState("0");
  const [supplier, setSupplier] = useState("");
  const [phone, setPhone] = useState("");
  const [undyed, setUndyed] = useState(false);
  const [width, setWidth] = useState("");
  const field = "w-full rounded-xl border-3 border-foreground bg-card px-3 py-2";

  const isNew = category === "__new";
  const finalCategory = isNew ? newCategory.trim().toLowerCase().replace(/\s+/g, "_") : category;

  return (
    <Panel title="New material" emoji="✨" className="mb-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1 text-sm font-semibold">
          <span className="opacity-70">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="e.g. Pink Sherbet spare" />
        </label>
        <label className="space-y-1 text-sm font-semibold">
          <span className="opacity-70">Type</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {categoryLabel(c)}
              </option>
            ))}
            <option value="__new">＋ New type…</option>
          </select>
        </label>
        {isNew ? (
          <label className="space-y-1 text-sm font-semibold">
            <span className="opacity-70">New type name</span>
            <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className={field} placeholder="e.g. spare main fabric" />
          </label>
        ) : null}
        <label className="space-y-1 text-sm font-semibold">
          <span className="opacity-70">Measured in</span>
          <select value={unit} onChange={(e) => setUnit(e.target.value)} className={field}>
            <option value="cm2">cm² (fabric)</option>
            <option value="cm">cm (elastic)</option>
            <option value="count">pieces</option>
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold">
          <span className="opacity-70">In stock</span>
          <input value={quantity} onChange={(e) => setQuantity(e.target.value)} inputMode="decimal" className={field} />
        </label>
        <label className="space-y-1 text-sm font-semibold">
          <span className="opacity-70">Alert at</span>
          <input value={threshold} onChange={(e) => setThreshold(e.target.value)} inputMode="decimal" className={field} />
        </label>
        <label className="space-y-1 text-sm font-semibold">
          <span className="opacity-70">Cost per unit</span>
          <input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" className={field} />
        </label>
        {unit === "cm2" ? (
          <label className="space-y-1 text-sm font-semibold">
            <span className="opacity-70">Roll width (cm)</span>
            <input value={width} onChange={(e) => setWidth(e.target.value)} inputMode="decimal" className={field} placeholder="e.g. 150 — lets you add stock in metres later" />
          </label>
        ) : null}
        <label className="space-y-1 text-sm font-semibold">
          <span className="opacity-70">Supplier</span>
          <input value={supplier} onChange={(e) => setSupplier(e.target.value)} className={field} />
        </label>
        <label className="space-y-1 text-sm font-semibold">
          <span className="opacity-70">Supplier phone</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
        </label>
        <label className="flex cursor-pointer items-center gap-2 self-end rounded-xl border-3 border-foreground bg-card px-3 py-2 text-sm font-semibold">
          <input type="checkbox" checked={undyed} onChange={(e) => setUndyed(e.target.checked)} />
          Undyed (dye into a colour later)
        </label>
      </div>
      <div className="mt-4 flex gap-2">
        <button
          disabled={!name.trim() || !finalCategory}
          onClick={() =>
            onCreate({
              name: name.trim(),
              category: finalCategory,
              unit,
              quantity: Number(quantity) || 0,
              low_stock_threshold: Number(threshold) || 0,
              cost_per_unit: Number(cost) || 0,
              supplier_name: supplier,
              supplier_phone: phone,
              is_undyed: undyed,
              width_cm: unit === "cm2" && width.trim() !== "" ? Number(width) || null : null,
            })
          }
          className="rounded-full border-4 border-foreground bg-primary px-4 py-2 font-bold text-primary-foreground shadow-pop-sm disabled:opacity-40"
        >
          Add to the shelf
        </button>
        <button onClick={onCancel} className="rounded-full border-4 border-foreground bg-card px-4 py-2 font-bold">
          Cancel
        </button>
      </div>
    </Panel>
  );
}

/* ── Card view ───────────────────────────────────────────────────────────── */

function MaterialCard({
  material,
  scale,
  categories,
  onSave,
  onDelete,
}: {
  material: MaterialRow;
  scale: LengthScale;
  categories: string[];
  onSave: (patch: Partial<MaterialRow>) => void;
  onDelete: () => void;
}) {
  const u = material.unit;
  const W = material.width_cm;
  const [name, setName] = useState(material.name);
  const [category, setCategory] = useState(material.category);
  const [qty, setQty] = useState(toDisplay(material.quantity, material.unit, scale, W));
  const isFabric = material.unit === "cm2";
  const [hex, setHex] = useState(material.color_hex ?? "");
  const [width, setWidth] = useState(material.width_cm == null ? "" : String(material.width_cm));
  const widthNum = isFabric && width.trim() !== "" ? Number(width) : null;
  const [threshold, setThreshold] = useState(toDisplay(material.low_stock_threshold, material.unit, scale, W));
  const [cost, setCost] = useState(costToDisplay(material.cost_per_unit, material.unit, scale, W));
  useEffect(() => {
    setQty(toDisplay(material.quantity, material.unit, scale, W));
    setThreshold(toDisplay(material.low_stock_threshold, material.unit, scale, W));
    setCost(costToDisplay(material.cost_per_unit, material.unit, scale, W));
  }, [scale, material.quantity, material.low_stock_threshold, material.cost_per_unit, material.unit]);
  const [supplier, setSupplier] = useState(material.supplier_name);
  const [phone, setPhone] = useState(material.supplier_phone);
  const dirty =
    name !== material.name ||
    category !== material.category ||
    supplier !== material.supplier_name ||
    phone !== material.supplier_phone ||
    qty !== toDisplay(material.quantity, u, scale, W) ||
    threshold !== toDisplay(material.low_stock_threshold, u, scale, W) ||
    cost !== costToDisplay(material.cost_per_unit, u, scale, W) ||
    hex !== (material.color_hex ?? "") ||
    (isFabric && (material.width_cm ?? null) !== widthNum);
  const low = isLow(material);
  const input = "w-full rounded-lg border-3 border-foreground bg-card px-2 py-1";

  return (
    <div
      className={`rounded-2xl border-4 border-foreground p-4 shadow-pop-sm transition-transform hover:-translate-y-0.5 ${
        low ? "bg-destructive/10" : "bg-background"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        {hex ? (
          <input
            type="color"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            aria-label={`Colour swatch for ${material.name}`}
            className="h-7 w-7 shrink-0 cursor-pointer rounded-full border-2 border-foreground bg-card p-0"
          />
        ) : null}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 rounded-lg border-3 border-transparent bg-transparent font-display text-lg leading-tight focus:border-foreground focus:bg-card"
        />
        {low ? (
          <span className="animate-wiggle rounded-full border-3 border-foreground bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground">
            low
          </span>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-semibold">
        <label className="space-y-1">
          <span className="block opacity-70">In stock ({displayUnit(u, scale, W)})</span>
          <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" className={input} />
        </label>
        <label className="space-y-1">
          <span className="block opacity-70">Alert at</span>
          <input value={threshold} onChange={(e) => setThreshold(e.target.value)} inputMode="decimal" className={input} />
        </label>
        <label className="space-y-1">
          <span className="block opacity-70">₹ per {displayUnit(u, scale, W)}</span>
          <input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" className={input} />
        </label>
        {isFabric ? (
          <label className="space-y-1">
            <span className="block opacity-70">Roll width (cm)</span>
            <input value={width} onChange={(e) => setWidth(e.target.value)} inputMode="decimal" className={input} />
          </label>
        ) : null}
        <label className="col-span-3 space-y-1">
          <span className="block opacity-70">Type</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {categoryLabel(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-2 space-y-1">
          <span className="block opacity-70">Supplier</span>
          <input value={supplier} onChange={(e) => setSupplier(e.target.value)} className={input} />
        </label>
        <label className="space-y-1">
          <span className="block opacity-70">Phone</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className={input} />
        </label>
        <label className="col-span-3 flex items-center gap-2">
          <span className="opacity-70">Swatch (optional)</span>
          {hex ? (
            <button type="button" onClick={() => setHex("")} className="underline">
              remove
            </button>
          ) : (
            <button type="button" onClick={() => setHex("#ff3d9a")} className="underline">
              add colour
            </button>
          )}
        </label>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          Value {money(Number(material.quantity) * Number(material.cost_per_unit))}
        </span>
        <div className="flex gap-2">
          <RestockButton m={material} scale={scale} onSave={(patch) => onSave(patch)} />
          <button onClick={onDelete} className="rounded-full border-3 border-foreground bg-card px-3 py-1 font-bold">
            Delete
          </button>
          <button
            disabled={!dirty}
            onClick={() =>
              onSave({
                name: name.trim(),
                category,
                supplier_name: supplier,
                supplier_phone: phone,
                quantity: fromDisplay(qty, u, scale, W),
                low_stock_threshold: fromDisplay(threshold, u, scale, W),
                cost_per_unit: costFromDisplay(cost, u, scale, W),
                color_hex: hex || null,
                ...(isFabric ? { width_cm: widthNum } : {}),
              })
            }
            className="rounded-full border-3 border-foreground bg-primary px-3 py-1 font-bold text-primary-foreground disabled:opacity-40"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
