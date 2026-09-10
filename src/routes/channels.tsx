import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/AppShell";
import { BRA_SIZES, BRIEF_SIZES } from "@/lib/inventory-data";
import { useCostSettings, useDesigns, useMaterials } from "@/lib/inventory-store";
import {
  allocateTargets,
  changeReason,
  pendingChanges,
  tasksCsv,
  useChannels,
  useCompleteTask,
  useCreateTasks,
  useDeleteListing,
  useListings,
  useStockTasks,
  useUpdateChannel,
  useUpdateListing,
  useUpsertListings,
  type Target,
} from "@/lib/channel-stock";

export const Route = createFileRoute("/channels")({
  head: () => ({
    meta: [
      { title: "Marketplace stock · Divine Perception 11:11 Stockroom" },
      {
        name: "description",
        content:
          "See what every Flipkart listing should show, and get an exact hand-update list while the Flipkart connection is down.",
      },
      { property: "og:title", content: "Marketplace stock · Divine Perception 11:11" },
      { property: "og:description", content: "Honest listing quantities and a manual update checklist." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChannelsPage,
});

function ChannelsPage() {
  const { data: channels = [] } = useChannels();
  const { data: listings = [] } = useListings();
  const { data: designs = [] } = useDesigns();
  const { data: materials = [] } = useMaterials();
  const { data: cost } = useCostSettings();
  const { data: tasks = [] } = useStockTasks();

  const updateChannel = useUpdateChannel();
  const upsertListings = useUpsertListings();
  const updateListing = useUpdateListing();
  const deleteListing = useDeleteListing();
  const createTasks = useCreateTasks();
  const completeTask = useCompleteTask();

  const [channelId, setChannelId] = useState("flipkart");
  const [addDesignId, setAddDesignId] = useState<number | null>(null);
  const [addType, setAddType] = useState<"bra" | "brief">("bra");
  const [addSizes, setAddSizes] = useState<string[]>([]);
  const [paste, setPaste] = useState("");

  const channel = channels.find((c) => c.id === channelId) ?? channels[0];
  const targets = useMemo(
    () => (cost ? allocateTargets(listings, channels, designs, materials, cost) : []),
    [listings, channels, designs, materials, cost],
  );
  const mine = targets.filter((t) => t.listing.channel_id === channel?.id);
  const changes = pendingChanges(mine);
  const pendingTasks = tasks.filter((t) => t.status === "pending" && t.channel_id === channel?.id);
  const sizes = addType === "bra" ? BRA_SIZES : BRIEF_SIZES;

  const addListings = () => {
    if (!addDesignId || !addSizes.length || !channel) return;
    const design = designs.find((d) => d.id === addDesignId);
    upsertListings.mutate(
      addSizes.map((size) => ({
        channel_id: channel.id,
        design_id: addDesignId,
        design_name: design?.name ?? "",
        product_type: addType,
        size,
        sku: "",
        listed_qty: 0,
        active: true,
      })),
      {
        onSuccess: () => {
          toast.success(`${addSizes.length} listings added`);
          setAddSizes([]);
        },
        onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
      },
    );
  };

  const applyPaste = () => {
    const rows = paste
      .split("\n")
      .map((l) => l.split(/[,\t]/).map((x) => x.trim()))
      .filter((p) => p[0]);
    let hit = 0;
    for (const [sku, qty] of rows) {
      const match = mine.find((t) => t.listing.sku && t.listing.sku === sku);
      if (!match) continue;
      hit++;
      updateListing.mutate({ id: match.listing.id, patch: { listed_qty: Number(qty) || 0 } });
    }
    toast[hit ? "success" : "error"](hit ? `Updated ${hit} listings from your paste` : "No matching listing codes found");
    if (hit) setPaste("");
  };

  const makeTodo = () => {
    if (!channel) return;
    createTasks.mutate(
      changes.map((t) => ({
        channel_id: channel.id,
        listing_id: t.listing.id,
        sku: t.listing.sku,
        design_name: t.listing.design_name,
        product_type: t.listing.product_type,
        size: t.listing.size,
        from_qty: t.listing.listed_qty,
        to_qty: t.target,
        reason: changeReason(t),
      })),
      { onSuccess: () => toast.success("To-do list ready") },
    );
  };

  const copyList = (rows: Target[]) => {
    const text = rows
      .map(
        (t) =>
          `${t.listing.sku || "(no code)"}\t${t.listing.design_name} ${t.listing.product_type} ${t.listing.size}\t${t.listing.listed_qty} → ${t.target}`,
      )
      .join("\n");
    navigator.clipboard?.writeText(text);
    toast.success("Copied");
  };

  const downloadCsv = (rows: Target[]) => {
    const blob = new Blob([tasksCsv(rows)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${channel?.id ?? "channel"}-stock-update.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <AppShell>
      <h1 className="mb-1 font-display text-4xl">Marketplace stock</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Every listing quantity here is backed by real material in your shelves — nothing is promised that you can't
        actually cut and sew.
      </p>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        {channels.map((c) => (
          <button
            key={c.id}
            onClick={() => setChannelId(c.id)}
            className={`rounded-2xl border-4 border-foreground p-4 text-left shadow-pop transition-transform hover:-translate-y-0.5 ${
              c.id === channel?.id ? "bg-primary text-primary-foreground" : "bg-card"
            }`}
          >
            <div className="font-display text-xl">{c.name}</div>
            <div className="text-xs opacity-80">
              {c.active ? "Selling now" : "Switched off"} · {c.api_mode === "api" ? "updates itself" : "update by hand"}
            </div>
            <div className="mt-1 text-xs opacity-80">
              {listings.filter((l) => l.channel_id === c.id).length} listings · shows at most {c.display_cap}
            </div>
          </button>
        ))}
      </div>

      {channel ? (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title={`${channel.name} settings`} emoji="🎛️">
              <div className="grid gap-3 text-sm font-semibold">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={channel.active}
                    onChange={(e) => updateChannel.mutate({ id: channel.id, patch: { active: e.target.checked } })}
                  />
                  I'm selling on {channel.name} right now
                </label>
                <label className="space-y-1">
                  <span className="opacity-70">Most a listing may ever show</span>
                  <input
                    type="number"
                    min={1}
                    value={channel.display_cap}
                    onChange={(e) =>
                      updateChannel.mutate({
                        id: channel.id,
                        patch: { display_cap: Math.max(1, Number(e.target.value) || 1) },
                      })
                    }
                    className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
                  />
                  <span className="block text-xs font-normal text-muted-foreground">
                    Higher numbers look better in marketplace search, but the tool will never show more than the
                    material actually allows.
                  </span>
                </label>
                <label className="space-y-1">
                  <span className="opacity-70">Connection</span>
                  <select
                    value={channel.api_mode}
                    onChange={(e) => updateChannel.mutate({ id: channel.id, patch: { api_mode: e.target.value } })}
                    className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
                  >
                    <option value="manual">Update by hand (API not working)</option>
                    <option value="api">Automatic (API working)</option>
                  </select>
                </label>
              </div>
            </Panel>

            <Panel title="How to update by hand" emoji="📝">
              <ol className="list-decimal space-y-2 pl-5 text-sm">
                <li>Press <strong>Make my to-do list</strong> below — it lists only the listings whose number changed.</li>
                <li>
                  Open {channel.name} Seller Hub → <strong>Listings</strong> → <strong>My Listings</strong>, or use{" "}
                  <strong>Bulk Listings → Inventory update</strong> for many at once.
                </li>
                <li>
                  Search the listing code shown, set the stock field to the new number, save. For bulk, download the
                  CSV here and paste the two columns (code, quantity) into the marketplace's inventory sheet.
                </li>
                <li>Tick each line off here as you go, so the tool knows what {channel.name} is showing.</li>
              </ol>
              <p className="mt-3 rounded-xl border-3 border-foreground bg-secondary/30 p-3 text-xs">
                When the {channel.name} connection starts working, switch Connection to Automatic — the same numbers
                will be sent for you instead of being listed here.
              </p>
            </Panel>
          </div>

          <Panel title="What needs changing" emoji="🚨" className="mt-6">
            {changes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Every listing already shows the right number. Nothing to do.</p>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap gap-2">
                  <button
                    onClick={makeTodo}
                    className="rounded-full border-4 border-foreground bg-primary px-4 py-2 font-display text-primary-foreground shadow-pop transition-transform hover:-translate-y-0.5"
                  >
                    Make my to-do list ({changes.length})
                  </button>
                  <button
                    onClick={() => copyList(changes)}
                    className="rounded-full border-3 border-foreground bg-card px-4 py-2 text-sm font-bold"
                  >
                    Copy
                  </button>
                  <button
                    onClick={() => downloadCsv(changes)}
                    className="rounded-full border-3 border-foreground bg-card px-4 py-2 text-sm font-bold"
                  >
                    Download sheet
                  </button>
                </div>
                <ul className="space-y-1 text-sm">
                  {changes.map((t) => (
                    <li
                      key={t.listing.id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border-3 border-foreground bg-background px-3 py-2"
                    >
                      <span className="font-bold">
                        {t.listing.design_name} · {t.listing.product_type} {t.listing.size}
                      </span>
                      <span className="font-mono text-xs">{t.listing.sku || "no code yet"}</span>
                      <span className="ml-auto whitespace-nowrap font-display text-lg">
                        {t.listing.listed_qty} → {t.target}
                      </span>
                      <span className="w-full text-xs text-muted-foreground">{changeReason(t)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Panel>

          {pendingTasks.length > 0 ? (
            <Panel title="My to-do list" emoji="✅" className="mt-6">
              <ul className="space-y-1 text-sm">
                {pendingTasks.map((t) => (
                  <li
                    key={t.id}
                    className="flex flex-wrap items-center gap-3 rounded-xl border-3 border-foreground bg-accent/20 px-3 py-2"
                  >
                    <span className="font-bold">
                      {t.design_name} · {t.product_type} {t.size}
                    </span>
                    <span className="font-mono text-xs">{t.sku || "no code yet"}</span>
                    <span className="font-display text-lg">
                      {t.from_qty} → {t.to_qty}
                    </span>
                    <button
                      onClick={() => completeTask.mutate(t)}
                      className="ml-auto rounded-full border-3 border-foreground bg-secondary px-3 py-1 text-xs font-bold"
                    >
                      Done on {channel.name}
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          <Panel title={`${channel.name} listings`} emoji="🛒" className="mt-6">
            {mine.length === 0 ? (
              <p className="text-sm text-muted-foreground">No listings yet — add some below.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="font-display">
                    <tr>
                      <th className="py-2">Design</th>
                      <th>Piece</th>
                      <th>Listing code</th>
                      <th>Showing now</th>
                      <th>Should show</th>
                      <th>Limited by</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {mine.map((t) => (
                      <tr key={t.listing.id} className="border-t-2 border-foreground/20">
                        <td className="py-1 font-semibold">{t.listing.design_name}</td>
                        <td className="capitalize">
                          {t.listing.product_type} {t.listing.size}
                        </td>
                        <td>
                          <input
                            defaultValue={t.listing.sku}
                            onBlur={(e) =>
                              e.target.value !== t.listing.sku &&
                              updateListing.mutate({ id: t.listing.id, patch: { sku: e.target.value } })
                            }
                            placeholder="paste code"
                            className="w-40 rounded-lg border-2 border-foreground bg-background px-2 py-1 font-mono text-xs"
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            defaultValue={t.listing.listed_qty}
                            onBlur={(e) =>
                              updateListing.mutate({
                                id: t.listing.id,
                                patch: { listed_qty: Math.max(0, Number(e.target.value) || 0) },
                              })
                            }
                            className="w-20 rounded-lg border-2 border-foreground bg-background px-2 py-1"
                          />
                        </td>
                        <td className="font-display text-lg">{t.target}</td>
                        <td className="text-xs text-muted-foreground">{t.limitedBy ?? "—"}</td>
                        <td>
                          <button
                            onClick={() => deleteListing.mutate(t.listing.id)}
                            className="rounded-full border-2 border-foreground px-2 py-0.5 text-xs"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Panel title="Add listings" emoji="➕">
              <div className="grid gap-3 text-sm font-semibold">
                <label className="space-y-1">
                  <span className="opacity-70">Design</span>
                  <select
                    value={addDesignId ?? ""}
                    onChange={(e) => setAddDesignId(Number(e.target.value))}
                    className="w-full rounded-xl border-3 border-foreground bg-background px-3 py-2"
                  >
                    <option value="">Choose…</option>
                    {designs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex gap-2">
                  {(["bra", "brief"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        setAddType(t);
                        setAddSizes([]);
                      }}
                      className={`flex-1 rounded-xl border-3 border-foreground px-3 py-2 capitalize ${
                        addType === t ? "bg-primary text-primary-foreground" : "bg-background"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      onClick={() =>
                        setAddSizes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))
                      }
                      className={`rounded-lg border-2 border-foreground px-2 py-1 text-xs ${
                        addSizes.includes(s) ? "bg-secondary" : "bg-background"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setAddSizes([...sizes])}
                    className="rounded-full border-3 border-foreground bg-card px-3 py-1 text-xs font-bold"
                  >
                    All sizes
                  </button>
                  <button
                    onClick={addListings}
                    disabled={!addDesignId || !addSizes.length}
                    className="rounded-full border-4 border-foreground bg-primary px-4 py-1.5 font-display text-primary-foreground shadow-pop disabled:opacity-50"
                  >
                    Add {addSizes.length || ""} listings
                  </button>
                </div>
              </div>
            </Panel>

            <Panel title={`Paste what ${channel.name} shows today`} emoji="📥">
              <p className="mb-2 text-xs text-muted-foreground">
                One line per listing: listing code, quantity. Paste straight from your seller-panel export to re-sync
                after doing updates elsewhere.
              </p>
              <textarea
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                rows={6}
                placeholder={"DP-PINK-BRA-34C, 5\nDP-PINK-BRF-12, 3"}
                className="w-full rounded-xl border-3 border-foreground bg-background p-3 font-mono text-xs"
              />
              <button
                onClick={applyPaste}
                disabled={!paste.trim()}
                className="mt-2 rounded-full border-4 border-foreground bg-primary px-4 py-1.5 font-display text-primary-foreground shadow-pop disabled:opacity-50"
              >
                Update from paste
              </button>
            </Panel>
          </div>
        </>
      ) : null}
    </AppShell>
  );
}
