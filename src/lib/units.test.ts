import { describe, expect, it } from "vitest";
import { colourFamily, costFromDisplay, costToDisplay, fromDisplay, toDisplay } from "./units";

describe("cm / m conversion", () => {
  it("shows 22,755 cm² as 2.2755 m²", () => expect(toDisplay(22755, "cm2", "m")).toBe("2.2755"));
  it("saves 1.5 m² as 15,000 cm²", () => expect(fromDisplay("1.5", "cm2", "m")).toBe(15000));
  it("saves 2 m of elastic as 200 cm", () => expect(fromDisplay("2", "cm", "m")).toBe(200));
  it("leaves pieces unchanged", () => expect(fromDisplay("7", "count", "m")).toBe(7));
  it("₹0.01/cm² shows as ₹100/m²", () => expect(costToDisplay(0.01, "cm2", "m")).toBe("100"));
  it("₹5/m elastic saves as ₹0.05/cm", () => expect(costFromDisplay("5", "cm", "m")).toBe(0.05));
  it("30,000 cm² of a 150 cm roll shows as 3 m @100cm", () => expect(toDisplay(30000, "cm2", "m", 150)).toBe("3"));
  it("groups colour families", () => expect(colourFamily("White 1")).toBe("White"));
});
