import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { PATTERN_SOURCE_URL, syncPatterns } from "@/lib/pattern-sync.functions";

import { AppShell, Panel } from "@/components/AppShell";
import {
  useChartsSite,
  useCreatePattern,
  useDeletePattern,
  usePatterns,
  useSaveChartsSite,
  useUpdatePattern,
  type PatternChartRow,
  type PatternRow,
} from "@/lib/inventory-store";

export const Route = createFileRoute("/patterns")({
  head: () => ({
    meta: [
      { title: "Patterns · Divine Perception 11:11 Stockroom" },
      {
        name: "description",
        content:
          "Your bra and brief style library: each pattern stores its size-by-size fabric area chart and hardware needs.",
      },
      { property: "og:title", content: "Patterns · Divine Perception 11:11 Stockroom" },
      { property: "og:description", content: "Bra and brief styles with their fabric area charts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PatternsPage,
});

const CHART_FIELDS: { key: keyof PatternChartRow; label: string; unit: string }[] = [
  { key: "main", label: "Main fabric", unit: "cm²" },
  { key: "inner", label: "Inner fabric", unit: "cm²" },
  { key: "band", label: "Band fabric", unit: "cm²" },
  { key: "foldover", label: "Foldover elastic", unit: "cm" },
  { key: "band_elastic", label: "Band elastic", unit: "cm" },
];

function PatternsPage() {
  const { data: patterns = [] } = usePatterns();
  const { data: chartsSite } = useChartsSite();
  const remove = useDeletePattern();
  const [openId, setOpenId] = useState<number | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);

  const runSync = useServerFn(syncPatterns);
  const sync = useMutation({
    mutationFn: () => runSync(),
    onSuccess: (r) => toast.success(r.message),
    onError: (e) => toast.error((e as Error).message),
  });

  const bras = patterns.filter((p) => p.product_type === "bra");
  const briefs = patterns.filter((p) => p.product_type === "brief");

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="mb-1 font-display text-4xl">Patterns</h1>
          <p className="max-w-xl text-sm text-muted-foreground">
            Each bra or brief style you make, with its size-by-size fabric area chart and hardware needs. Link a
            pattern to a design on the Designs page. When your fabric charts site is ready, add its link below.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => sync.mutate()}
            disabled={sync.isPending}
            className="rounded-full border-4 border-foreground bg-secondary px-4 py-2 font-display text-lg shadow-pop transition-transform hover:-translate-y-0.5 disabled:opacity-50"
          >
            {sync.isPending ? "Syncing…" : "⤓ Sync charts"}
          </button>
          <button
            onClick={() => setAdding((a) => !a)}
            className="rounded-full border-4 border-foreground bg-primary px-4 py-2 font-display text-lg text-primary-foreground shadow-pop transition-transform hover:-translate-y-0.5"
          >
            {adding ? "Cancel" : "+ New pattern"}
          </button>
        </div>
      </div>
      <p className="mb-6 max-w-xl text-xs text-muted-foreground">
        “Sync charts” pulls every bra and brief pattern with its size-by-size area chart from{" "}
        <a href={PATTERN_SOURCE_URL} target="_blank" rel="noreferrer" className="font-semibold underline">
          Pattern Breath Master
        </a>{" "}
        — new patterns are added, saved patterns' fabric areas are refreshed (your elastic lengths are kept).
      </p>

      <ChartsSiteCard />

      {adding ? (
        <div className="mb-6">
          <PatternForm onCancel={() => setAdding(false)} onDone={() => setAdding(false)} />
        </div>
      ) : null}

      {[
        { title: "Bra styles", emoji: "👙", list: bras },
        { title: "Brief styles", emoji: "🩲", list: briefs },
      ].map((group) => (
        <Panel key={group.title} title={group.title} emoji={group.emoji} className="mb-6">
          {group.list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No {group.title.toLowerCase()} yet.</p>
          ) : (
            <div className="space-y-3">
              {group.list.map((p) => {
                const sizes = Object.keys(p.area_chart ?? {});
                const open = openId === p.id;
                const editing = editId === p.id;
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border-4 border-foreground bg-background p-4 shadow-pop-sm"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-display text-xl">{p.name}</h3>
                      <span className="rounded-full border-3 border-foreground bg-secondary px-2 py-0.5 text-xs font-bold">
                        {sizes.length} sizes
                      </span>
                      {p.source_url ? (
                        <a
                          href={p.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold underline"
                        >
                          source ↗
                        </a>
                      ) : null}
                      <div className="ml-auto flex gap-2">
                        <button
                          onClick={() => setOpenId(open ? null : p.id)}
                          className="rounded-full border-3 border-foreground bg-secondary px-3 py-1 text-xs font-bold"
                        >
                          {open ? "Hide chart" : "Area chart"}
                        </button>
                        <button
                          onClick={() => setEditId(editing ? null : p.id)}
                          className="rounded-full border-3 border-foreground bg-accent px-3 py-1 text-xs font-bold"
                        >
                          {editing ? "Cancel" : "Edit"}
                        </button>
                        <button
                          onClick={() => {
                            if (!confirm(`Delete pattern "${p.name}"?`)) return;
                            remove.mutate(p.id, {
                              onSuccess: () => toast.success("Pattern deleted"),
                              onError: (e) => toast.error((e as Error).message),
                            });
                          }}
                          className="rounded-full border-3 border-foreground bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    {p.notes ? <p className="mt-1 text-xs text-muted-foreground">{p.notes}</p> : null}
                    {open ? <ChartTable pattern={p} /> : null}
                    {editing ? (
                      <div className="mt-4">
                        <PatternForm pattern={p} onCancel={() => setEditId(null)} onDone={() => setEditId(null)} />
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      ))}
    </AppShell>
  );
}

function ChartsSiteCard() {
  const { data: site } = useChartsSite();
  const save = useSaveChartsSite();
  const [editing, setEditing] = useState(false);
  const [url, setUrl] = useState<string | null>(null);

  const current = url ?? site?.url ?? "";

  return (
    <Panel title="Fabric charts site" emoji="🔗" className="mb-6">
      {site?.url && !editing ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <a href={site.url} target="_blank" rel="noreferrer" className="break-all font-semibold underline">
            {site.label || site.url} ↗
          </a>
          <button
            onClick={() => setEditing(true)}
            className="rounded-full border-3 border-foreground bg-card px-3 py-1 text-xs font-bold"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={current}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-fabric-charts-site…"
            className="min-w-52 flex-1 rounded-full border-3 border-foreground bg-card px-4 py-2 text-sm"
          />
          <button
            onClick={() =>
              save.mutate(
                { url: current.trim(), label: site?.label || "Fabric charts" },
                {
                  onSuccess: () => {
                    toast.success("Link saved");
                    setEditing(false);
                    setUrl(null);
                  },
                  onError: (e) => toast.error((e as Error).message),
                },
              )
            }
            disabled={save.isPending}
            className="rounded-full border-3 border-foreground bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50"
          >
            Save link
          </button>
        </div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        When you add a new style there, copy its name and area chart into a pattern here, then link that pattern to a
        design.
      </p>
    </Panel>
  );
}

function ChartTable({ pattern }: { pattern: PatternRow }) {
  const sizes = Object.keys(pattern.area_chart ?? {});
  const fields = CHART_FIELDS.filter((f) => sizes.some((s) => pattern.area_chart[s]?.[f.key] != null));
  const hw = Object.entries(pattern.hardware ?? {}).filter(([, v]) => v);
  return (
    <div className="mt-3 overflow-x-auto rounded-xl border-3 border-foreground bg-card p-3">
      <table className="w-full min-w-[34rem] text-xs">
        <thead>
          <tr className="border-b-2 border-foreground text-left font-display">
            <th className="py-1 pr-2">Size</th>
            {fields.map((f) => (
              <th key={f.key} className="py-1 pr-2">
                {f.label} ({f.unit})
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sizes.map((s) => (
            <tr key={s} className="border-b border-foreground/10">
              <td className="py-1 pr-2 font-bold">{s}</td>
              {fields.map((f) => (
                <td key={f.key} className="py-1 pr-2">
                  {pattern.area_chart[s]?.[f.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {hw.length ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Hardware per piece: {hw.map(([k, v]) => `${v} ${k}`).join(", ")}
        </p>
      ) : null}
    </div>
  );
}

function PatternForm({ pattern, onCancel, onDone }: { pattern?: PatternRow; onCancel: () => void; onDone: () => void }) {
  const create = useCreatePattern();
  const update = useUpdatePattern();
  const [name, setName] = useState(pattern?.name ?? "");
  const [type, setType] = useState<"bra" | "brief">(pattern?.product_type ?? "bra");
  const [sourceUrl, setSourceUrl] = useState(pattern?.source_url ?? "");
  const [notes, setNotes] = useState(pattern?.notes ?? "");
  const [chartText, setChartText] = useState(() => chartToText(pattern?.area_chart ?? {}));
  const [hwText, setHwText] = useState(() =>
    Object.entries(pattern?.hardware ?? {})
      .map(([k, v]) => `${k}=${v}`)
      .join(" "),
  );
  const busy = create.isPending || update.isPending;
  const field = "w-full rounded-xl border-3 border-foreground bg-card px-3 py-2";

  function save() {
    let chart: Record<string, PatternChartRow>;
    try {
      chart = textToChart(chartText);
    } catch (e) {
      toast.error((e as Error).message);
      return;
    }
    const hardware: Record<string, number> = {};
    for (const pair of hwText.split(/[\s,]+/).filter(Boolean)) {
      const [k, v] = pair.split("=");
      if (k && Number(v) > 0) hardware[k.trim()] = Number(v);
    }
    const row = {
      name: name.trim(),
      product_type: type,
      source_url: sourceUrl.trim(),
      notes,
      area_chart: chart,
      hardware,
      active: pattern?.active ?? true,
    };
    const opts = {
      onSuccess: () => {
        toast.success(pattern ? "Pattern saved" : "Pattern added");
        onDone();
      },
      onError: (e: unknown) => toast.error((e as Error).message),
    };
    if (pattern) update.mutate({ id: pattern.id, patch: row }, opts);
    else create.mutate(row, opts);
  }

  return (
    <div className="space-y-3 rounded-3xl border-4 border-foreground bg-card p-5 shadow-pop">
      <h3 className="font-display text-2xl">{pattern ? "Edit pattern" : "New pattern"}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Style name
          <input value={name} onChange={(e) => setName(e.target.value)} className={`mt-1 ${field}`} placeholder="e.g. Everyday T-shirt Bra" />
        </label>
        <label className="text-sm font-semibold">
          Type
          <select value={type} onChange={(e) => setType(e.target.value as "bra" | "brief")} className={`mt-1 ${field}`}>
            <option value="bra">Bra</option>
            <option value="brief">Brief</option>
          </select>
        </label>
        <label className="text-sm font-semibold">
          Source link (from your charts site)
          <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} className={`mt-1 ${field}`} placeholder="https://…" />
        </label>
        <label className="text-sm font-semibold">
          Notes
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className={`mt-1 ${field}`} />
        </label>
      </div>
      <label className="block text-sm font-semibold">
        Area chart — one size per line: <span className="font-mono text-xs">size main=… inner=… band=… foldover=… band_elastic=…</span>
        <textarea
          value={chartText}
          onChange={(e) => setChartText(e.target.value)}
          rows={8}
          className={`mt-1 font-mono text-xs ${field}`}
          placeholder={"34C main=770 inner=693 band=240 foldover=100 band_elastic=160\n12 main=520 inner=468 band=180 foldover=95"}
        />
      </label>
      <label className="block text-sm font-semibold">
        Hardware per piece (bras) — e.g. <span className="font-mono text-xs">rings=2 sliders=2 hooks=2 eyes=6</span>
        <input value={hwText} onChange={(e) => setHwText(e.target.value)} className={`mt-1 font-mono text-xs ${field}`} />
      </label>
      <div className="flex gap-2 pt-1">
        <button
          onClick={save}
          disabled={busy || !name.trim() || !chartText.trim()}
          className="rounded-full border-4 border-foreground bg-primary px-4 py-2 font-display text-lg text-primary-foreground shadow-pop disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save pattern"}
        </button>
        <button onClick={onCancel} className="rounded-full border-3 border-foreground bg-card px-4 py-2 text-sm font-semibold">
          Cancel
        </button>
      </div>
    </div>
  );
}

function chartToText(chart: Record<string, PatternChartRow>): string {
  return Object.entries(chart)
    .map(([size, row]) => {
      const parts = Object.entries(row)
        .filter(([, v]) => v != null)
        .map(([k, v]) => `${k}=${v}`)
        .join(" ");
      return `${size} ${parts}`.trim();
    })
    .join("\n");
}

function textToChart(text: string): Record<string, PatternChartRow> {
  const chart: Record<string, PatternChartRow> = {};
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const [size, ...pairs] = line.split(/\s+/);
    if (!size || pairs.length === 0) throw new Error(`Line "${line}" needs a size and at least one value`);
    const row: PatternChartRow = {};
    for (const pair of pairs) {
      const [k, v] = pair.split("=");
      const num = Number(v);
      if (!k || !Number.isFinite(num)) throw new Error(`Can't read "${pair}" on line "${line}"`);
      (row as Record<string, number>)[k] = num;
    }
    chart[size] = row;
  }
  if (Object.keys(chart).length === 0) throw new Error("Add at least one size line");
  return chart;
}
