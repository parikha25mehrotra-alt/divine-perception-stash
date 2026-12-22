import { useMemo, useState } from "react";
import { UNIT_LABEL, type MaterialRow } from "@/lib/inventory-store";
import { fabricMetres } from "@/lib/units";

/** Which material types each design part may use. */
export const PART_CATEGORIES: Record<string, string[]> = {
  main_fabric_id: ["main_fabric"],
  inner_fabric_id: ["inner_fabric"],
  closure_fabric_id: ["closure_fabric", "closure_band_fabric"],
  band_fabric_id: ["band_fabric", "closure_band_fabric"],
  foldover_elastic_id: ["foldover_elastic"],
  band_elastic_id: ["band_elastic"],
  thread_material_id: ["thread"],
};

const SEARCH_FROM = 8; // show the search box once a list is longer than this

function left(m: MaterialRow) {
  const qty = Number(m.quantity);
  if (m.unit === "cm2") return fabricMetres(qty);
  return `${Math.round(qty).toLocaleString()} ${UNIT_LABEL[m.unit] ?? m.unit}`;
}

export function MaterialPicker({
  materials,
  categories,
  value,
  onChange,
  emptyLabel = "— none —",
  ariaLabel,
  disabled,
  className = "",
}: {
  materials: MaterialRow[];
  categories: string[];
  value: number | null;
  onChange: (id: number | null) => void;
  emptyLabel?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [q, setQ] = useState("");

  const options = useMemo(
    () =>
      materials
        .filter((m) => categories.includes(m.category) || m.id === value)
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    [materials, categories, value],
  );

  const needle = q.trim().toLowerCase();
  const shown = needle
    ? options.filter((m) => m.id === value || m.name.toLowerCase().includes(needle))
    : options;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {options.length > SEARCH_FROM ? (
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${options.length}…`}
          aria-label={ariaLabel ? `Search ${ariaLabel}` : "Search materials"}
          className="w-full rounded-md border-2 border-foreground/40 bg-card px-2 py-1 text-xs font-normal"
        />
      ) : null}
      <select
        aria-label={ariaLabel}
        value={value ?? ""}
        disabled={disabled}
        onChange={(e) => {
          onChange(e.target.value ? Number(e.target.value) : null);
          setQ("");
        }}
        className="w-full rounded-md border-2 border-foreground bg-background px-2 py-1.5 text-sm font-normal"
      >
        <option value="">{emptyLabel}</option>
        {shown.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name} · {left(m)}
            {!categories.includes(m.category) ? " (other type)" : ""}
          </option>
        ))}
        {needle && shown.length === 0 ? <option disabled>No match for “{q}”</option> : null}
      </select>
    </div>
  );
}
