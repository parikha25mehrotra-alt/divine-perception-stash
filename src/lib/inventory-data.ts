import type { Material, DesignConfig, AppSettings } from './inventory-types'

// ── Consumption matrices ─────────────────────────────────────────────────────

// Main fabric consumption per bra size (cm²) — from production area calculator
export const BRA_MAIN_MAP: Record<string, number> = {
  "30A": 540, "30B": 603.8, "30C": 667.5, "30D": 731.3, "30DD": 795,
  "30E": 858.8, "30F": 922.5, "30G": 986.3, "30H": 1050,
  "32A": 620, "32B": 675, "32C": 730, "32D": 785, "32DD": 840,
  "32E": 895, "32F": 950, "32G": 1005, "32H": 1060,
  "34A": 670, "34B": 720, "34C": 770, "34D": 820, "34DD": 870,
  "34E": 920, "34F": 970, "34G": 1020, "34H": 1070,
  "36A": 720, "36B": 765, "36C": 810, "36D": 855, "36DD": 900,
  "36E": 945, "36F": 990, "36G": 1035, "36H": 1080,
  "38A": 750, "38B": 808.8, "38C": 867.5, "38D": 926.3, "38DD": 985,
  "38E": 1043.8, "38F": 1102.5, "38G": 1161.3, "38H": 1220,
  "40A": 800, "40B": 868.8, "40C": 937.5, "40D": 1006.3, "40DD": 1075,
  "40E": 1143.8, "40F": 1212.5, "40G": 1281.3, "40H": 1350,
  "42A": 850, "42B": 917.5, "42C": 985, "42D": 1052.5, "42DD": 1120,
  "42E": 1187.5, "42F": 1255, "42G": 1322.5, "42H": 1390,
  "44A": 950, "44B": 1018.8, "44C": 1087.5, "44D": 1156.3, "44DD": 1225,
  "44E": 1293.8, "44F": 1362.5, "44G": 1431.3, "44H": 1500,
  "46A": 1042, "46B": 1111.8, "46C": 1181.5, "46D": 1251.3, "46DD": 1321,
  "46E": 1390.8, "46F": 1460.5, "46G": 1530.3, "46H": 1600,
  "48A": 1145, "48B": 1214.4, "48C": 1283.8, "48D": 1353.1, "48DD": 1422.5,
  "48E": 1491.9, "48F": 1561.3, "48G": 1630.6, "48H": 1700,
}

// Band cloth consumption per bra size (cm²) — from band cloth area calculator
export const BRA_BAND_MAP: Record<string, number> = {
  "30A": 200, "30B": 200, "30C": 200, "30D": 200, "30DD": 200,
  "30E": 200, "30F": 200, "30G": 200, "30H": 200,
  "32A": 240, "32B": 240, "32C": 240, "32D": 240, "32DD": 241,
  "32E": 241, "32F": 241, "32G": 241, "32H": 241,
  "34A": 240, "34B": 240, "34C": 240, "34D": 240, "34DD": 240,
  "34E": 240, "34F": 240, "34G": 240, "34H": 240,
  "36A": 240, "36B": 241, "36C": 243, "36D": 244, "36DD": 245,
  "36E": 246, "36F": 248, "36G": 249, "36H": 250,
  "38A": 280, "38B": 283, "38C": 285, "38D": 288, "38DD": 290,
  "38E": 293, "38F": 295, "38G": 298, "38H": 300,
  "40A": 290, "40B": 293, "40C": 295, "40D": 298, "40DD": 300,
  "40E": 303, "40F": 305, "40G": 308, "40H": 310,
  "42A": 300, "42B": 301, "42C": 303, "42D": 304, "42DD": 305,
  "42E": 306, "42F": 308, "42G": 309, "42H": 310,
  "44A": 315, "44B": 316, "44C": 316, "44D": 317, "44DD": 318,
  "44E": 318, "44F": 319, "44G": 319, "44H": 320,
  "46A": 325, "46B": 326, "46C": 326, "46D": 327, "46DD": 328,
  "46E": 328, "46F": 329, "46G": 329, "46H": 330,
  "48A": 350, "48B": 351, "48C": 353, "48D": 354, "48DD": 355,
  "48E": 356, "48F": 358, "48G": 359, "48H": 360,
}

// Foldover elastic per bra band (cm) — same for all cups within a band
export const BRA_FOLDOVER_MAP: Record<string, number> = {
  "30": 100, "32": 100, "34": 100,
  "36": 110, "38": 110, "40": 110, "42": 110,
  "44": 120, "46": 120, "48": 120,
}

// Band elastic total per bra band (cm) = col1 + col2 from chart
export const BRA_BAND_ELASTIC_MAP: Record<string, number> = {
  "30": 140, "32": 152, "34": 160,
  "36": 166, "38": 180, "40": 185, "42": 200,
  "44": 205, "46": 215, "48": 220,
}

// Brief consumption per size
export const BRIEF_MAP: Record<string, { main: number; inner: number; band: number; foldover: number }> = {
  "8":  { main: 420,  inner: 590,  band: 875,  foldover: 200 },
  "10": { main: 523,  inner: 705,  band: 1140, foldover: 200 },
  "12": { main: 575,  inner: 765,  band: 1270, foldover: 200 },
  "14": { main: 625,  inner: 820,  band: 1400, foldover: 210 },
  "16": { main: 675,  inner: 880,  band: 1530, foldover: 210 },
  "18": { main: 725,  inner: 935,  band: 1660, foldover: 210 },
  "20": { main: 780,  inner: 995,  band: 1790, foldover: 210 },
  "22": { main: 830,  inner: 1050, band: 1920, foldover: 220 },
  "24": { main: 880,  inner: 1111, band: 2050, foldover: 220 },
}

export const BRA_SIZES = [
  "30A","30B","30C","30D","30DD","30E","30F","30G","30H",
  "32A","32B","32C","32D","32DD","32E","32F","32G","32H",
  "34A","34B","34C","34D","34DD","34E","34F","34G","34H",
  "36A","36B","36C","36D","36DD","36E","36F","36G","36H",
  "38A","38B","38C","38D","38DD","38E","38F","38G","38H",
  "40A","40B","40C","40D","40DD","40E","40F","40G","40H",
  "42A","42B","42C","42D","42DD","42E","42F","42G","42H",
  "44A","44B","44C","44D","44DD","44E","44F","44G","44H",
  "46A","46B","46C","46D","46DD","46E","46F","46G","46H",
  "48A","48B","48C","48D","48DD","48E","48F","48G","48H",
]

export const BRIEF_SIZES = ["8","10","12","14","16","18","20","22","24"]
export const BRA_BANDS = ["30","32","34","36","38","40","42","44","46","48"]
export const BRA_CUPS = ["A","B","C","D","DD","E","F","G","H"]

// Hardware per bra (fixed, count)
export const BRA_HARDWARE = { rings: 2, sliders: 2, hooks: 2, eyes: 6 }

// ── Initial materials ────────────────────────────────────────────────────────

export const INITIAL_MATERIALS: Material[] = [
  // ── Inner fabric (shared across all designs)
  { id: 1, name: "Inner Fabric", category: "inner_fabric", unit: "cm2", quantity: 238680, lowStockThreshold: 5000, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.0375 },

  // ── Main fabrics (one per design)
  { id: 151, name: "The New Leaf Main", category: "main_fabric", unit: "cm2", quantity: 27340, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.02 },
  { id: 152, name: "Mauve Main", category: "main_fabric", unit: "cm2", quantity: 22755, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.04 },
  { id: 153, name: "Goddess Main", category: "main_fabric", unit: "cm2", quantity: 35043, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.08 },
  { id: 154, name: "Golden Era Main", category: "main_fabric", unit: "cm2", quantity: 34355, lowStockThreshold: 1700, supplierName: "TF", supplierPhone: "", costPerUnit: 0.08 },
  { id: 155, name: "Indian Wedding Main", category: "main_fabric", unit: "cm2", quantity: 33000, lowStockThreshold: 1700, supplierName: "TF", supplierPhone: "", costPerUnit: 0.08 },
  { id: 156, name: "Cinderella Main", category: "main_fabric", unit: "cm2", quantity: 46935, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.04 },
  { id: 157, name: "Mint Noel Main", category: "main_fabric", unit: "cm2", quantity: 46659, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.02 },
  { id: 158, name: "Oranges Main", category: "main_fabric", unit: "cm2", quantity: 35650, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.04 },
  { id: 159, name: "Beach Vibes Main", category: "main_fabric", unit: "cm2", quantity: 35400, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.04 },
  { id: 160, name: "Baby Bird Main", category: "main_fabric", unit: "cm2", quantity: 24198, lowStockThreshold: 1700, supplierName: "TF", supplierPhone: "", costPerUnit: 0.08 },
  { id: 161, name: "Chartreuse Main", category: "main_fabric", unit: "cm2", quantity: 36424, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.04 },
  { id: 162, name: "Sakura Main", category: "main_fabric", unit: "cm2", quantity: 25197, lowStockThreshold: 1700, supplierName: "FC", supplierPhone: "", costPerUnit: 0.04 },
  { id: 163, name: "Pink Sherbet Main", category: "main_fabric", unit: "cm2", quantity: 22844, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.04 },
  { id: 164, name: "Old Hollywood Main", category: "main_fabric", unit: "cm2", quantity: 28860, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.08 },
  { id: 165, name: "Red Seaweed Main", category: "main_fabric", unit: "cm2", quantity: 28600, lowStockThreshold: 1700, supplierName: "MGW", supplierPhone: "", costPerUnit: 0.08 },

  // ── Closure fabrics
  { id: 181, name: "Black 1", category: "closure_fabric", unit: "cm2", quantity: 9768, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 182, name: "Blue 1", category: "closure_fabric", unit: "cm2", quantity: 10340, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 183, name: "Blue 2", category: "closure_fabric", unit: "cm2", quantity: 11342, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 184, name: "Cream 2.A", category: "closure_fabric", unit: "cm2", quantity: 9212, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 185, name: "Cream 2.B", category: "closure_fabric", unit: "cm2", quantity: 44040, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 186, name: "Green 1", category: "closure_fabric", unit: "cm2", quantity: 4500, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 187, name: "Green 2", category: "closure_fabric", unit: "cm2", quantity: 11232, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 188, name: "Orange 1", category: "closure_fabric", unit: "cm2", quantity: 0, lowStockThreshold: 0, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 189, name: "Pink 1", category: "closure_fabric", unit: "cm2", quantity: 13064, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 190, name: "Purple 1", category: "closure_fabric", unit: "cm2", quantity: 9792, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 191, name: "Purple 2", category: "closure_fabric", unit: "cm2", quantity: 16796, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 192, name: "Red 1", category: "closure_fabric", unit: "cm2", quantity: 40806, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 193, name: "White 1", category: "closure_fabric", unit: "cm2", quantity: 0, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },
  { id: 194, name: "Yellow 1", category: "closure_fabric", unit: "cm2", quantity: 7020, lowStockThreshold: 500, supplierName: "Jain B", supplierPhone: "+919310902351", costPerUnit: 0.01 },

  // ── Band fabrics
  { id: 166, name: "Red 1", category: "band_fabric", unit: "cm2", quantity: 16830, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 167, name: "Brown 1", category: "band_fabric", unit: "cm2", quantity: 16200, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 168, name: "Purple 2", category: "band_fabric", unit: "cm2", quantity: 50140, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 169, name: "Green 2", category: "band_fabric", unit: "cm2", quantity: 16740, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 170, name: "Green 3", category: "band_fabric", unit: "cm2", quantity: 17298, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 171, name: "Cream 2.a", category: "band_fabric", unit: "cm2", quantity: 17372, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 172, name: "Yellow 2", category: "band_fabric", unit: "cm2", quantity: 16920, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 173, name: "Brown 1 (alt)", category: "band_fabric", unit: "cm2", quantity: 15480, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 174, name: "Blue 1", category: "band_fabric", unit: "cm2", quantity: 16020, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 175, name: "Pink 1", category: "band_fabric", unit: "cm2", quantity: 34920, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 176, name: "Blue 2", category: "band_fabric", unit: "cm2", quantity: 17670, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 177, name: "Purple 1", category: "band_fabric", unit: "cm2", quantity: 14400, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 178, name: "Cream 2.b", category: "band_fabric", unit: "cm2", quantity: 16200, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 179, name: "Green 1", category: "band_fabric", unit: "cm2", quantity: 34000, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },
  { id: 180, name: "Yellow 1", category: "band_fabric", unit: "cm2", quantity: 21100, lowStockThreshold: 2500, supplierName: "MGW/TF", supplierPhone: "", costPerUnit: 0.03 },

  // ── Foldover elastics
  { id: 144, name: "Red 1", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 146, name: "Green 2", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 148, name: "Pink 1", category: "foldover_elastic", unit: "cm", quantity: 4000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 195, name: "Black 2", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 196, name: "Cream 1", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 197, name: "Blue 1", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 198, name: "Blue 2", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 199, name: "Cream 2", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 200, name: "Orange 1", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 201, name: "Black 1", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 202, name: "Yellow 1", category: "foldover_elastic", unit: "cm", quantity: 8000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 203, name: "Brown 1", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 204, name: "Green 3", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 205, name: "Purple 2", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 206, name: "Green 1", category: "foldover_elastic", unit: "cm", quantity: 5000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 207, name: "Purple 1", category: "foldover_elastic", unit: "cm", quantity: 5000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },
  { id: 36, name: "Yellow 2", category: "foldover_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.045 },

  // ── Band elastics
  { id: 145, name: "Red 1", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 147, name: "Green 2", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 149, name: "Pink 1", category: "band_elastic", unit: "cm", quantity: 4000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 208, name: "Black 2", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 209, name: "Cream 1", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 210, name: "Blue 1", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 211, name: "Blue 2", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 212, name: "Cream 2", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 213, name: "Orange 1", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 214, name: "Black 1", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 215, name: "Yellow 1", category: "band_elastic", unit: "cm", quantity: 8000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 216, name: "Brown 1", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 217, name: "Green 3", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 218, name: "Purple 2", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 219, name: "Green 1", category: "band_elastic", unit: "cm", quantity: 5000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 220, name: "Purple 1", category: "band_elastic", unit: "cm", quantity: 5000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },
  { id: 34, name: "Yellow 2", category: "band_elastic", unit: "cm", quantity: 10000, lowStockThreshold: 250, supplierName: "Dharm Tr. Co.", supplierPhone: "+917011650515", costPerUnit: 0.046 },

  // ── Hardware
  { id: 30, name: "Rings", category: "rings", unit: "count", quantity: 2000, lowStockThreshold: 20, supplierName: "Ankit", supplierPhone: "+919910393900", costPerUnit: 1.25 },
  { id: 31, name: "Sliders", category: "sliders", unit: "count", quantity: 2000, lowStockThreshold: 20, supplierName: "Ankit", supplierPhone: "+919910393900", costPerUnit: 1.25 },
  { id: 32, name: "Hooks", category: "hooks", unit: "count", quantity: 2400, lowStockThreshold: 40, supplierName: "", supplierPhone: "", costPerUnit: 0.025 },
  { id: 33, name: "Eyes", category: "eyes", unit: "count", quantity: 7200, lowStockThreshold: 120, supplierName: "", supplierPhone: "", costPerUnit: 0.05 },

  // ── Packaging
  { id: 38, name: "Gold Packaging Bag", category: "packaging_bag", unit: "count", quantity: 88, lowStockThreshold: 20, supplierName: "Bakeyy", supplierPhone: "", costPerUnit: 3.8 },
  { id: 39, name: "Courier Red Bag", category: "courier_bag", unit: "count", quantity: 100, lowStockThreshold: 20, supplierName: "Amazon", supplierPhone: "", costPerUnit: 3.5 },
  { id: 40, name: "Box", category: "box", unit: "count", quantity: 20, lowStockThreshold: 5, supplierName: "Amazon", supplierPhone: "", costPerUnit: 11 },
  { id: 37, name: "Fabric Label 1", category: "fabric_label", unit: "count", quantity: 500, lowStockThreshold: 25, supplierName: "City Ribbons", supplierPhone: "+918383909294", costPerUnit: 4.5 },
  { id: 221, name: "DP11:11 tag", category: "fabric_label", unit: "cm", quantity: 500, lowStockThreshold: 25, supplierName: "City Ribbons", supplierPhone: "+918383909294", costPerUnit: 4.5 },

  // ── Closure band fabric (legacy)
  { id: 2, name: "Red 1", category: "closure_band_fabric", unit: "cm2", quantity: 40806, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 3, name: "Blue 1", category: "closure_band_fabric", unit: "cm2", quantity: 10340, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 4, name: "Blue 2", category: "closure_band_fabric", unit: "cm2", quantity: 11342, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 5, name: "Green 1", category: "closure_band_fabric", unit: "cm2", quantity: 4500, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 6, name: "Green 2", category: "closure_band_fabric", unit: "cm2", quantity: 11232, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 7, name: "Purple 1", category: "closure_band_fabric", unit: "cm2", quantity: 9792, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 8, name: "Purple 2", category: "closure_band_fabric", unit: "cm2", quantity: 16796, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 10, name: "White 1", category: "closure_band_fabric", unit: "cm2", quantity: 0, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 11, name: "Pink 1", category: "closure_band_fabric", unit: "cm2", quantity: 13064, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 141, name: "Yellow 1", category: "closure_band_fabric", unit: "cm2", quantity: 7020, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 142, name: "Cream 2.A", category: "closure_band_fabric", unit: "cm2", quantity: 9212, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
  { id: 143, name: "Cream 2.B", category: "closure_band_fabric", unit: "cm2", quantity: 44040, lowStockThreshold: 500, supplierName: "", supplierPhone: "", costPerUnit: 0.01 },
]

// ── Initial designs ──────────────────────────────────────────────────────────

export const INITIAL_DESIGNS: DesignConfig[] = [
  {
    id: 4, name: "The New Leaf", notes: "Green 1 palette, Pink 1 elastics",
    mainFabricId: 151, innerFabricId: 1, closureFabricId: 186, bandFabricId: 179,
    foldoverElasticId: 148, bandElasticId: 149,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 5, name: "Mauve", notes: "Purple 1 palette",
    mainFabricId: 152, innerFabricId: 1, closureFabricId: 190, bandFabricId: 177,
    foldoverElasticId: 207, bandElasticId: 220,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 6, name: "Goddess", notes: "Cream 2.B palette",
    mainFabricId: 153, innerFabricId: 1, closureFabricId: 185, bandFabricId: 178,
    foldoverElasticId: 199, bandElasticId: 212,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 7, name: "Golden Era", notes: "Yellow 1 palette",
    mainFabricId: 154, innerFabricId: 1, closureFabricId: 194, bandFabricId: 180,
    foldoverElasticId: 202, bandElasticId: 215,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 8, name: "Indian Wedding", notes: "Red 1 palette",
    mainFabricId: 155, innerFabricId: 1, closureFabricId: 192, bandFabricId: 166,
    foldoverElasticId: 144, bandElasticId: 145,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 9, name: "Cinderella", notes: "Blue 2 palette",
    mainFabricId: 156, innerFabricId: 1, closureFabricId: 183, bandFabricId: 176,
    foldoverElasticId: 198, bandElasticId: 211,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 10, name: "Mint Noel", notes: "Green 2 palette — bra and brief",
    mainFabricId: 157, innerFabricId: 1, closureFabricId: 187, bandFabricId: 169,
    foldoverElasticId: 146, bandElasticId: 147,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 11, name: "Oranges", notes: "Orange main, Green 1 closure/band",
    mainFabricId: 158, innerFabricId: 1, closureFabricId: 186, bandFabricId: 179,
    foldoverElasticId: 200, bandElasticId: 213,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 12, name: "Beach Vibes", notes: "Pink 1 palette",
    mainFabricId: 159, innerFabricId: 1, closureFabricId: 189, bandFabricId: 175,
    foldoverElasticId: 148, bandElasticId: 149,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 13, name: "Baby Bird", notes: "Cream 2.A palette",
    mainFabricId: 160, innerFabricId: 1, closureFabricId: 184, bandFabricId: 171,
    foldoverElasticId: 199, bandElasticId: 212,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 14, name: "Chartreuse", notes: "Purple 1 palette",
    mainFabricId: 161, innerFabricId: 1, closureFabricId: 190, bandFabricId: 177,
    foldoverElasticId: 207, bandElasticId: 220,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 15, name: "Sakura", notes: "Green 2 palette",
    mainFabricId: 162, innerFabricId: 1, closureFabricId: 187, bandFabricId: 169,
    foldoverElasticId: 146, bandElasticId: 147,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 16, name: "Pink Sherbet", notes: "Pink 1 palette",
    mainFabricId: 163, innerFabricId: 1, closureFabricId: 189, bandFabricId: 175,
    foldoverElasticId: 148, bandElasticId: 149,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 17, name: "Old Hollywood", notes: "White 1 palette",
    mainFabricId: 164, innerFabricId: 1, closureFabricId: 193, bandFabricId: 10,
    foldoverElasticId: 196, bandElasticId: 209,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
  {
    id: 18, name: "Red Seaweed", notes: "Red 1 palette",
    mainFabricId: 165, innerFabricId: 1, closureFabricId: 192, bandFabricId: 166,
    foldoverElasticId: 144, bandElasticId: 145,
    platforms: ["Amazon IN", "Flipkart", "MyDukaan", "Shopify US"], active: true,
  },
]

export const DEFAULT_SETTINGS: AppSettings = {
  webhookUrl: "https://your-vercel-app.vercel.app/api/webhooks/inventory-action",
  webhookToken: "",
  platforms: [
    { name: "Amazon IN",  type: "marketplace", active: true, placeholder: 5, hardStop: 2 },
    { name: "Flipkart",   type: "marketplace", active: true, placeholder: 5, hardStop: 2 },
    { name: "MyDukaan",   type: "webstore",    active: true, placeholder: 0, hardStop: 1 },
    { name: "Shopify US", type: "webstore",    active: true, placeholder: 0, hardStop: 1 },
  ],
}

// Inner fabric consumption for bra: estimated as main × 0.9 (cup lining)
// This factor is used in cost calculations; bra inner doesn't include band area
export const BRA_INNER_FACTOR = 0.9

/** Every bra also uses closure fabric (hooks & eyes panel). */
export const CLOSURE_FABRIC_BRA_CM2 = 200

// ── Helper: get main fabric consumption for a SKU ────────────────────────────
export function getMainFabricConsumption(productType: 'bra' | 'brief', size: string): number {
  if (productType === 'brief') return BRIEF_MAP[size]?.main ?? 0
  return BRA_MAIN_MAP[size] ?? 0
}

// ── Helper: calculate material cost for one piece ────────────────────────────
export interface BraCostBreakdown {
  mainCm2: number; mainCost: number
  innerCm2: number; innerCost: number
  bandCm2: number; bandCost: number
  closureCm2: number; closureCost: number
  foldoverCm: number; foldoverCost: number
  bandElasticCm: number; bandElasticCost: number
  hardwareCost: number
  total: number
}

export interface BriefCostBreakdown {
  mainCm2: number; mainCost: number
  innerCm2: number; innerCost: number
  bandCm2: number; bandCost: number
  foldoverCm: number; foldoverCost: number
  total: number
}

export function calcBraCostBreakdown(size: string, design: DesignConfig, materials: Material[]): BraCostBreakdown {
  const mat = (id: number) => materials.find(m => m.id === id)?.costPerUnit ?? 0
  const band = size.match(/\d+/)?.[0] ?? '34'
  const mainCm2 = BRA_MAIN_MAP[size] ?? 800
  const innerCm2 = Math.round(mainCm2 * BRA_INNER_FACTOR)
  const bandCm2 = BRA_BAND_MAP[size] ?? 280
  const closureCm2 = CLOSURE_FABRIC_BRA_CM2
  const foldoverCm = BRA_FOLDOVER_MAP[band] ?? 110
  const bandElasticCm = BRA_BAND_ELASTIC_MAP[band] ?? 170
  const hardwareCost = BRA_HARDWARE.rings * mat(30) + BRA_HARDWARE.sliders * mat(31) +
    BRA_HARDWARE.hooks * mat(32) + BRA_HARDWARE.eyes * mat(33)
  const mainCost = mainCm2 * mat(design.mainFabricId)
  const innerCost = innerCm2 * mat(design.innerFabricId)
  const bandCost = bandCm2 * mat(design.bandFabricId)
  const closureCost = closureCm2 * mat(design.closureFabricId)
  const foldoverCost = foldoverCm * mat(design.foldoverElasticId)
  const bandElasticCost = bandElasticCm * mat(design.bandElasticId)
  const total = mainCost + innerCost + bandCost + closureCost + foldoverCost + bandElasticCost + hardwareCost
  return { mainCm2, mainCost, innerCm2, innerCost, bandCm2, bandCost, closureCm2, closureCost, foldoverCm, foldoverCost, bandElasticCm, bandElasticCost, hardwareCost, total }
}

export function calcBriefCostBreakdown(size: string, design: DesignConfig, materials: Material[]): BriefCostBreakdown {
  const mat = (id: number) => materials.find(m => m.id === id)?.costPerUnit ?? 0
  const b = BRIEF_MAP[size]
  if (!b) return { mainCm2: 0, mainCost: 0, innerCm2: 0, innerCost: 0, bandCm2: 0, bandCost: 0, foldoverCm: 0, foldoverCost: 0, total: 0 }
  const mainCost = b.main * mat(design.mainFabricId)
  const innerCost = b.inner * mat(design.innerFabricId)
  const bandCost = b.band * mat(design.bandFabricId)
  const foldoverCost = b.foldover * mat(design.foldoverElasticId)
  return { mainCm2: b.main, mainCost, innerCm2: b.inner, innerCost, bandCm2: b.band, bandCost, foldoverCm: b.foldover, foldoverCost, total: mainCost + innerCost + bandCost + foldoverCost }
}

export function calcMaterialCost(productType: 'bra' | 'brief', size: string, design: DesignConfig, materials: Material[]): number {
  if (productType === 'brief') return calcBriefCostBreakdown(size, design, materials).total
  return calcBraCostBreakdown(size, design, materials).total
}

// ── Yield helpers ────────────────────────────────────────────────────────────
export const MIN_BRA_SIZE = '30A'  // smallest main fabric footprint
export const MAX_BRA_SIZE = '48H'  // largest main fabric footprint
export const MIN_BRIEF_SIZE = '8'
export const MAX_BRIEF_SIZE = '24'

export function getDesignYield(fabricCm2: number) {
  const maxBra = Math.floor(fabricCm2 / (BRA_MAIN_MAP[MIN_BRA_SIZE] ?? 540))
  const minBra = Math.floor(fabricCm2 / (BRA_MAIN_MAP[MAX_BRA_SIZE] ?? 1700))
  const maxBrief = Math.floor(fabricCm2 / (BRIEF_MAP[MIN_BRIEF_SIZE]?.main ?? 420))
  const minBrief = Math.floor(fabricCm2 / (BRIEF_MAP[MAX_BRIEF_SIZE]?.main ?? 880))
  return { maxBra, minBra, maxBrief, minBrief }
}

// ── Threshold logic ──────────────────────────────────────────────────────────
export const MAX_BRA_CM2 = BRA_MAIN_MAP[MAX_BRA_SIZE] ?? 1700
export const MAX_BRIEF_CM2 = BRIEF_MAP[MAX_BRIEF_SIZE]?.main ?? 880

export function getFabricTier(
  fabricCm2: number,
  placeholder: number
): { tier: 'healthy' | 'brief_low' | 'critical'; braSafetyPool: number; briefSafetyPool: number } {
  const braSafetyPool = MAX_BRA_CM2 * placeholder
  const briefSafetyPool = MAX_BRIEF_CM2 * placeholder
  let tier: 'healthy' | 'brief_low' | 'critical' = 'healthy'
  if (fabricCm2 < braSafetyPool) tier = 'critical'
  else if (fabricCm2 < braSafetyPool + briefSafetyPool) tier = 'brief_low'
  return { tier, braSafetyPool, briefSafetyPool }
}

export function getSizesAtRisk(fabricCm2: number, threshold: number): { bra: string[], brief: string[] } {
  const braRisk = BRA_SIZES.filter(s => (BRA_MAIN_MAP[s] ?? 0) * threshold > fabricCm2)
  const briefRisk = BRIEF_SIZES.filter(s => (BRIEF_MAP[s]?.main ?? 0) * threshold > fabricCm2)
  return { bra: braRisk, brief: briefRisk }
}
