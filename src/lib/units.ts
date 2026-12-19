// Display scale for stock: stored values are always cm / cm² (or pieces).
export type LengthScale = "cm" | "m";

/**
 * Every fabric is viewed at this one width so amounts compare across fabrics.
 * Each material's own roll width is still saved and used when you restock.
 */
export const FABRIC_VIEW_WIDTH_CM = 100;

/** cm² → metres of a FABRIC_VIEW_WIDTH_CM-wide strip, e.g. "2.28 m @100cm". */
export function fabricMetres(cm2: number): string {
  const m = Number(cm2) / (FABRIC_VIEW_WIDTH_CM * 100);
  return `${(Math.round(m * 100) / 100).toLocaleString()} m @${FABRIC_VIEW_WIDTH_CM}cm`;
}

/** How many stored units fit in one displayed unit. */
export function unitFactor(unit: string, scale: LengthScale, _widthCm?: number | null): number {
  if (scale === "cm") return 1;
  // Fabric is shown as metres at the common view width, not each roll's own width.
  if (unit === "cm2") return FABRIC_VIEW_WIDTH_CM * 100;
  if (unit === "cm") return 100; // 1 m = 100 cm
  return 1;
}

export function displayUnit(unit: string, scale: LengthScale, _widthCm?: number | null): string {
  if (unit === "cm2") return scale === "m" ? `m @${FABRIC_VIEW_WIDTH_CM}cm` : "cm²";
  if (unit === "cm") return scale === "m" ? "m" : "cm";
  if (unit === "count") return "pcs";
  return unit;
}

/** Stored → displayed number, rounded for editing. */
export function toDisplay(value: number, unit: string, scale: LengthScale, widthCm?: number | null): string {
  const v = Number(value) / unitFactor(unit, scale, widthCm);
  return String(Math.round(v * 10_000) / 10_000);
}

/** Displayed input → stored number. */
export function fromDisplay(input: string, unit: string, scale: LengthScale, widthCm?: number | null): number {
  return (Number(input) || 0) * unitFactor(unit, scale, widthCm);
}

/** Cost per stored unit → cost per displayed unit. */
export function costToDisplay(costPerStored: number, unit: string, scale: LengthScale, widthCm?: number | null): string {
  const v = Number(costPerStored) * unitFactor(unit, scale, widthCm);
  return String(Math.round(v * 10_000) / 10_000);
}

export function costFromDisplay(input: string, unit: string, scale: LengthScale, widthCm?: number | null): number {
  return (Number(input) || 0) / unitFactor(unit, scale, widthCm);
}

/** Colour family from a name like "Dusty Pink 3" or "Cream 2.A" → "Dusty Pink" / "Cream". */
export function colourFamily(name: string): string {
  return name.replace(/\s*\d+(\.[A-Za-z0-9]+)?\s*$/, "").trim() || name;
}

/** True only for colour-coded stock like "Green 2" or "Cream 2.B", not design fabrics like "Red Seaweed Main". */
export function isColourName(name: string): boolean {
  return /^[A-Za-z][A-Za-z ]*\s\d+(\.[A-Za-z0-9]+)?$/.test(name.trim());
}
