import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, Panel, Stat } from "@/components/AppShell";
import { BannerImage, BannerViewer } from "@/components/BannerViewer";
import heroShop from "@/assets/hero-shop.jpg";
import hero2 from "@/assets/hero-2.jpg";
import hero3 from "@/assets/hero-3.jpg";
import hero4 from "@/assets/hero-4.jpg";
import {
  useBannerLibrary,
  useBannerSignedUrl,
  type BannerItem,
} from "@/lib/inventory-store";

const BANNERS = [
  { src: hero2, alt: "Cartoon lingerie atelier with dress forms and fabric rolls", tag: "The Atelier" },
  { src: hero3, alt: "Floating ribbons, rings, sliders and thread spools", tag: "The Trims" },
  { src: hero4, alt: "Packing table with gold bags, red bags and gift boxes", tag: "The Packing Table" },
  { src: heroShop, alt: "Illustrated fabric shop full of rolls and thread", tag: "The Stockroom" },
];

// Pick one banner per 4-day window so the image changes every 4 days.
const FOUR_DAYS = 4 * 24 * 60 * 60 * 1000;
const bannerWindow = Math.floor(Date.now() / FOUR_DAYS);
function staticBanner() {
  return BANNERS[bannerWindow % BANNERS.length]!;
}
import {
  SHELVES,
  UNIT_LABEL,
  categoryLabel,
  isLow,
  money,
  shelfOf,
  stockValue,
  useDesigns,
  useMaterials,
  useOrders,
} from "@/lib/inventory-store";
import { getDesignYield, getFabricTier } from "@/lib/inventory-data"; import { fabricMetres } from "@/lib/units";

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
  const { data: library = [] } = useBannerLibrary();

  const lowItems = materials.filter(isLow);
  const value = stockValue(materials);
  const mainFabrics = materials.filter((m) => m.category === "main_fabric");
  const totalMainCm2 = mainFabrics.reduce((s, m) => s + Number(m.quantity), 0);
  const buildable = getDesignYield(totalMainCm2);

  // Saved banners in rotation join the 4-day cycle (client-side, after mount).
  const rotating = library.filter((b) => b.inRotation);
  const [savedBanner, setSavedBanner] = useState<BannerItem | null>(null);
  useEffect(() => {
    if (rotating.length === 0) {
      setSavedBanner(null);
      return;
    }
    setSavedBanner(rotating[bannerWindow % rotating.length] ?? null);
  }, [rotating]);

  const banner = savedBanner ? null : staticBanner();
  const [viewing, setViewing] = useState(false);

  return (
    <AppShell>
      <section className="relative mb-8 overflow-hidden rounded-[2rem] border-4 border-foreground shadow-pop">
        <div className="relative aspect-[16/9] w-full sm:aspect-[3/1]">
          {savedBanner ? (
            <SavedBannerImg banner={savedBanner} />
          ) : (
            <img
              src={banner!.src}
              alt={banner!.alt}
              width={1536}
              height={768}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-foreground/80 via-foreground/40 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center gap-2 p-6 sm:p-10">
          <span className="w-fit animate-wiggle rounded-full border-3 border-foreground bg-accent px-3 py-1 text-xs font-bold uppercase tracking-widest text-accent-foreground">
            {savedBanner ? "Your banner library" : banner!.tag}
          </span>
          <h1 className="max-w-xl font-display text-3xl text-card sm:text-5xl">
            Every thread, ring &amp; ribbon in one magical place
          </h1>
          <p className="max-w-md text-sm text-card/90">
            {materials.length} materials · {designs.length} designs · updated live
          </p>
        </div>
        <button
          type="button"
          onClick={() => setViewing(true)}
          className="absolute right-3 top-3 z-10 rounded-md border-2 border-foreground bg-card/90 px-2 py-1 text-xs font-bold"
        >
          ⤢ View
        </button>
      </section>
      {viewing ? (
        <BannerViewer
          items={[
            savedBanner
              ? { path: savedBanner.path, caption: savedBanner.prompt }
              : { src: banner!.src, caption: banner!.alt },
          ]}
          index={0}
          onIndex={() => {}}
          onClose={() => setViewing(false)}
        />
      ) : null}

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
                  <span className="min-w-0">
                    <span className="block font-semibold leading-tight">{m.name}</span>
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

        <Panel title="Main fabric health" emoji="🌈" className="lg:col-span-2">
          <div className="space-y-2">
            {designs.map((d) => {
              const fabric = materials.find((m) => m.id === d.main_fabric_id);
              const cm2 = Number(fabric?.quantity ?? 0);
              const tier = getFabricTier(cm2, 5).tier;
              const y = getDesignYield(cm2);
              const colour =
                tier === "critical" ? "bg-destructive" : tier === "brief_low" ? "bg-accent" : "bg-secondary";
              return (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border-3 border-foreground bg-background px-3 py-2"
                >
                  <span className={`size-3 rounded-full border-2 border-foreground ${colour}`} />
                  <span className="w-36 font-semibold">{d.name}</span>
                  <span className="text-xs text-muted-foreground">{fabricMetres(cm2)} · {cm2.toLocaleString()} cm²</span>
                  <span className="ml-auto text-xs">
                    {y.minBra}–{y.maxBra} bras · {y.minBrief}–{y.maxBrief} briefs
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

function SavedBannerImg({ banner }: { banner: BannerItem }) {
  const { data: url, isError } = useBannerSignedUrl(banner.path);
  if (isError) return <div className="absolute inset-0 h-full w-full bg-muted" />;
  if (!url) return <div className="absolute inset-0 h-full w-full animate-pulse bg-muted" />;
  return <BannerImage src={url} alt={banner.prompt.slice(0, 80)} framing={banner.framing} />;
}
