import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/* Pulls bra/brief patterns and their size-by-size area charts from the
 * Pattern Breath Master site (its chart tables are publicly readable). */

export const PATTERN_SOURCE_URL = "https://pattern-breath-master.lovable.app";
const PBM_BASE = "https://c--6b2dd723-e36b-4f29-9594-b60e4edf1915-prod.lovable.cloud";
const PBM_KEY = "sb_publishable_8p-3nFDuAxjX0cIqbkJbEQ_YsnRCU5w";

type PbmDesign = { id: string; garment_type: string; name: string; notes: string | null };
type PbmSize = { id: string; garment_type: string; label: string; sort: number };
type PbmPiece = { design_id: string; name: string; fabric_id: string };
type PbmFabric = { id: string; name: string };
type PbmArea = { design_id: string; fabric_id: string; size_id: string; value: number };

async function pbmTable<T>(table: string): Promise<T[]> {
  const res = await fetch(`${PBM_BASE}/rest/v1/${table}?select=*`, {
    headers: { apikey: PBM_KEY },
  });
  if (!res.ok) throw new Error(`Pattern Breath Master ${table}: ${res.status}`);
  return (await res.json()) as T[];
}

/** Indian brief numbers on the charts site become AU chart sizes here (+4). */
function briefChartKey(label: string): string | null {
  const n = Number(label);
  return Number.isFinite(n) ? String(n + 4) : null;
}

export const syncPatterns = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [designs, sizes, pieces, fabrics, areas] = await Promise.all([
      pbmTable<PbmDesign>("designs"),
      pbmTable<PbmSize>("sizes"),
      pbmTable<PbmPiece>("pattern_pieces"),
      pbmTable<PbmFabric>("fabrics"),
      pbmTable<PbmArea>("area_values"),
    ]);

    const fabricName = new Map(fabrics.map((f) => [f.id, f.name.toLowerCase()]));
    const sizeById = new Map(sizes.map((s) => [s.id, s]));
    const piecesByDesign = new Map<string, PbmPiece[]>();
    for (const p of pieces) {
      const list = piecesByDesign.get(p.design_id) ?? [];
      list.push(p);
      piecesByDesign.set(p.design_id, list);
    }
    const areaByFabricSize = new Map<string, number>();
    for (const a of areas) {
      if (a.value == null) continue;
      areaByFabricSize.set(`${a.fabric_id}|${a.size_id}`, a.value);
    }

    const built: {
      name: string;
      product_type: "bra" | "brief";
      notes: string;
      chart: Record<string, Record<string, number>>;
    }[] = [];
    for (const d of designs) {
      if (d.garment_type !== "bra" && d.garment_type !== "brief") continue;
      const chart: Record<string, Record<string, number>> = {};
      for (const s of sizes.filter((s) => s.garment_type === d.garment_type)) {
        const key = d.garment_type === "bra" ? s.label : briefChartKey(s.label);
        if (!key) continue;
        const row: Record<string, number> = {};
        for (const p of piecesByDesign.get(d.id) ?? []) {
          const slot = fabricName.get(p.fabric_id) ?? p.name.toLowerCase();
          const v = areaByFabricSize.get(`${p.fabric_id}|${s.id}`);
          if (v != null) row[slot] = v;
        }
        if (Object.keys(row).length > 0) chart[key] = row;
      }
      if (Object.keys(chart).length === 0) continue;
      built.push({ name: d.name.trim(), product_type: d.garment_type, notes: d.notes ?? "", chart });
    }

    const { data: existing } = await context.supabase
      .from("patterns")
      .select("id, name, product_type, area_chart, hardware, notes");
    const rows = existing ?? [];
    const added: string[] = [];
    const updated: string[] = [];

    for (const p of built) {
      const match = rows.find(
        (r: { name: string; product_type: string }) =>
          r.name.toLowerCase() === p.name.toLowerCase() && r.product_type === p.product_type,
      );

      if (match) {
        // Merge: PBM only knows the fabric areas, so keep this app's elastic
        // measurements. Brief chart keys moved from "size+6" to AU "size+4";
        // each elastic value rides along with the size it belongs to.
        const old = (match.area_chart ?? {}) as Record<string, Record<string, number>>;
        const merged: Record<string, Record<string, number>> = {};
        for (const [key, row] of Object.entries(p.chart)) {
          const keepKey = p.product_type === "brief" ? String(Number(key) + 2) : key;
          const keep = old[keepKey] ?? {};
          const entry: Record<string, number> = { ...row };
          const keepFoldover = keep["foldover"] ?? row["foldover"];
          const keepBandElastic = keep["band_elastic"] ?? row["band_elastic"];
          if (keepFoldover != null) entry["foldover"] = keepFoldover;
          if (keepBandElastic != null) entry["band_elastic"] = keepBandElastic;
          merged[key] = entry;
        }
        const { error } = await context.supabase
          .from("patterns")
          .update({ area_chart: merged, source_url: PATTERN_SOURCE_URL })
          .eq("id", (match as { id: number }).id);
        if (error) throw error;
        updated.push(p.name);
      } else {
        const { error } = await context.supabase.from("patterns").insert({
          name: p.name,
          product_type: p.product_type,
          source_url: PATTERN_SOURCE_URL,
          notes: p.notes,
          area_chart: p.chart,
          hardware: {},
          active: true,
        });
        if (error) throw error;
        added.push(p.name);
      }
    }

    return {
      ok: true,
      patterns: built.length,
      added,
      updated,
      message: `Read ${built.length} patterns from Pattern Breath Master · ${added.length} new, ${updated.length} updated`,
    };
  });
