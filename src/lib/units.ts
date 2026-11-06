// Display scale for stock: stored values are always cm / cm² (or pieces).
export type LengthScale = "cm" | "m";

/** How many stored units fit in one displayed unit. */
export function unitFactor(unit: string, scale: LengthScale): number {
  if (scale === "cm") return 1;
  if (unit === "cm2") return 10_000; // 1 m² = 10,000 cm²
  if (unit === "cm") return 100; // 1 m = 100 cm
  return 1;
}

export function displayUnit(unit: string, scale: LengthScale): string {
  if (unit === "cm2") return scale === "m" ? "m²" : "cm²";
  if (unit === "cm") return scale === "m" ? "m" : "cm";
  if (unit === "count") return "pcs";
  return unit;
}

/** Stored → displayed number, rounded for editing. */
export function toDisplay(value: number, unit: string, scale: LengthScale): string {
  const v = Number(value) / unitFactor(unit, scale);
  return String(Math.round(v * 10_000) / 10_000);
}

/** Displayed input → stored number. */
export function fromDisplay(input: string, unit: string, scale: LengthScale): number {
  return (Number(input) || 0) * unitFactor(unit, scale);
}

/** Cost per stored unit → cost per displayed unit. */
export function costToDisplay(costPerStored: number, unit: string, scale: LengthScale): string {
  const v = Number(costPerStored) * unitFactor(unit, scale);
  return String(Math.round(v * 10_000) / 10_000);
}

export function costFromDisplay(input: string, unit: string, scale: LengthScale): number {
  return (Number(input) || 0) / unitFactor(unit, scale);
}

/** Colour family from a name like "Dusty Pink 3" → "Dusty Pink". */
export function colourFamily(name: string): string {
  return name.replace(/\s*\d+\s*$/, "").trim() || name;
}
