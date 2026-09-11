import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Panel, Stat } from "@/components/AppShell";
import heroShop from "@/assets/hero-shop.jpg";
import {
  SHELVES,
  UNIT_LABEL,
  categoryLabel,
  isLow,
  money,
  setYield,
  shelfOf,
  stockValue,
  useDesigns,
  useMaterials,
  useOrders,
} from "@/lib/inventory-store";
import { useStockTasks } from "@/lib/channel-stock";
import { getDesignYield, getFabricTier } from "@/lib/inventory-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Divine Perception 11:11 · Raw Material Stockroom" },
      {
        name: "description",
        content:
          "Live raw material stock, low-stock alerts, buildable units and costs for Divine Perception 11:11 lingerie production.",
      },
      { property: "og:title", content: "Divine Perception 11:11 · Raw Material Stockroom" },
      {
        property: "og:description",
        content: "Live raw material stock, alerts and buildable units for Divine Perception 11:11.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { data: materials = [], isLoading } = useMaterials();
  const { data: designs = [] } = useDesigns();
  const { data: orders = [] } = useOrders();
  const { data: tasks = [] } = useStockTasks();
  const pendingTasks = tasks.filter((t) => t.status === "pending");


  const lowItems = materials.filter(isLow);
  const value = stockValue(materials);
  const mainFabrics = materials.filter((m) => m.category === "main_fabric");
  const totalMainCm2 = mainFabrics.reduce((s, m) => s + Number(m.quantity), 0);
  const buildable = getDesignYield(totalMainCm2);

  return (
    <AppShell>
      <section className="relative mb-8 overflow-hidden rounded-[2rem] border-4 border-foreground shadow-pop">
        <img
          src={heroShop}
          alt="Illustrated fabric shop full of rolls, ribbons and thread spools"
          width={1536}
          height={768}
          className="h-56 w-full object-cover sm:h-72"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-foreground/80 via-foreground/40 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center gap-2 p-6 sm:p-10">
          <span className="w-fit animate-wiggle rounded-full border-3 border-foreground bg-accent px-3 py-1 text-xs font-bold uppercase tracking-widest text-accent-foreground">
            The Stockroom
          </span>
          <h1 className="max-w-xl font-display text-3xl text-card sm:text-5xl">
            Every thread, ring &amp; ribbon in one magical place
          </h1>
          <p className="max-w-md text-sm text-card/90">
            {materials.length} materials · {designs.length} designs · updated live
          </p>
        </div>
      </section>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Materials tracked"
          value={isLoading ? "…" : String(materials.length)}
          sub="across 6 shelves"
          tone="secondary"
        />
        <Stat label="Stock value" value={money(value)} sub="quantity × cost" tone="accent" />
        <Stat
          label="Needs restocking"
          value={String(lowItems.length)}
          sub={lowItems.length ? "at or below your alert level" : "all healthy"}
          tone={lowItems.length ? "destructive" : "primary"}
        />
        <Stat
          label="Buildable bras"
          value={`${buildable.minBra}–${buildable.maxBra}`}
          sub="from all main fabric"
          tone="primary"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Shelves" emoji="🧺" className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            {SHELVES.map((shelf, i) => {
              const items = materials.filter((m) => shelfOf(m.category) === shelf.id);
              const low = items.filter(isLow).length;
              return (
                <Link
                  key={shelf.id}
                  to="/materials"
                  search={{ shelf: shelf.id }}
                  style={{ animationDelay: `${i * 60}ms` }}
                  className="animate-pop-in group rounded-2xl border-4 border-foreground bg-background p-4 shadow-pop-sm transition-transform hover:-translate-y-1 hover:rotate-[-1deg]"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl transition-transform group-hover:scale-125">{shelf.emoji}</span>
                    <div>
                      <p className="font-display text-lg leading-tight">{shelf.label}</p>
                      <p className="text-xs text-muted-foreground">{shelf.blurb}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm font-semibold">
                    {items.length} items
                    {low > 0 ? (
                      <span className="ml-2 rounded-full bg-destructive px-2 py-0.5 text-xs text-destructive-foreground">
                        {low} low
                      </span>
                    ) : null}
                  </p>
                </Link>
              );
            })}
          </div>
        </Panel>

        <Panel title="Restock now" emoji="🚨">
          {lowItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing is low right now. Lovely.</p>
          ) : (
            <ul className="space-y-2">
              {lowItems.slice(0, 12).map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl border-3 border-foreground bg-destructive/10 px-3 py-2 text-sm"
                >
                  <span>
                    <span className="font-semibold">{m.name}</span>
                    <span className="block text-xs text-muted-foreground">{categoryLabel(m.category)}</span>
                  </span>
                  <span className="whitespace-nowrap text-xs">
                    {Number(m.quantity).toLocaleString()} {UNIT_LABEL[m.unit] ?? m.unit}
                  </span>
                </li>
              ))}
              {lowItems.length > 12 ? (
                <li className="text-xs text-muted-foreground">+{lowItems.length - 12} more on the Materials page</li>
              ) : null}
            </ul>
          )}
        </Panel>

        <Panel title="Marketplace to-dos" emoji="🛒" className="lg:col-span-3">
          {pendingTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing to change by hand right now.{" "}
              <Link to="/channels" className="font-semibold underline">
                Open marketplaces
              </Link>
            </p>
          ) : (
            <>
              <ul className="space-y-2 text-sm">
                {pendingTasks.slice(0, 6).map((t) => (
                  <li
                    key={t.id}
                    className="flex flex-wrap items-center gap-2 rounded-xl border-3 border-foreground bg-accent/20 px-3 py-2"
                  >
                    <span className="font-semibold">{t.sku || `${t.design_name} ${t.size}`}</span>
                    <span className="text-xs text-muted-foreground">
                      {t.design_name} · {t.product_type} {t.size} · {t.reason}
                    </span>
                    <span className="ml-auto whitespace-nowrap font-display">
                      {t.from_qty} → {t.to_qty}
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                to="/channels"
                className="mt-3 inline-block rounded-full border-3 border-foreground bg-primary px-3 py-1 text-sm font-bold text-primary-foreground shadow-pop-sm"
              >
                {pendingTasks.length} update{pendingTasks.length === 1 ? "" : "s"} to make →
              </Link>
            </>
          )}
        </Panel>


        <Panel title="Main fabric health" emoji="🌈" className="lg:col-span-2">
          <div className="space-y-2">
            {designs.map((d) => {
              const fabric = materials.find((m) => m.id === d.main_fabric_id);
              const cm2 = Number(fabric?.quantity ?? 0);
              const tier = getFabricTier(cm2, 5).tier;
              const y = getDesignYield(cm2);
              const s = setYield(cm2);
              const colour =
                tier === "critical" ? "bg-destructive" : tier === "brief_low" ? "bg-accent" : "bg-secondary";
              return (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border-3 border-foreground bg-background px-3 py-2"
                >
                  <span className={`size-3 rounded-full border-2 border-foreground ${colour}`} />
                  <span className="w-36 font-semibold">{d.name}</span>
                  <span className="text-xs text-muted-foreground">{cm2.toLocaleString()} cm²</span>
                  <span className="ml-auto text-xs">
                    {y.minBra}–{y.maxBra} bras · {y.minBrief}–{y.maxBrief} briefs · {s.minSets}–{s.maxSets} sets
                  </span>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel title="Latest orders" emoji="📮">
          {orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {orders.slice(0, 8).map((o) => (
                <li key={o.id} className="rounded-xl border-3 border-foreground bg-background px-3 py-2">
                  <p className="font-semibold">
                    {o.design_name} · {o.product_type} {o.size}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    ×{o.quantity} · {new Date(o.created_at).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
