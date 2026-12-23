import { Link, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { AuthGate, useSession } from "@/components/AuthGate";
import { supabase } from "@/integrations/supabase/client";
import { TEAM_EMAIL, TEAM_LABEL } from "@/lib/team-auth.functions";

import { SeasonWrapper, WrapperGarland, WrapperPicker, useActiveWrapper } from "@/components/SeasonWrapper";
import { WrapperCorner, WrapperHero, WrapperMark } from "@/components/WrapperArt";

function SessionBadge() {
  const { email } = useSession();
  const qc = useQueryClient();
  if (!email) return null;
  const who = email.toLowerCase() === TEAM_EMAIL ? TEAM_LABEL : email;
  return (
    <div className="ml-auto flex items-center gap-2">
      <span className="hidden text-xs font-semibold text-muted-foreground sm:inline">{who}</span>
      <button
        onClick={async () => {
          await qc.cancelQueries();
          qc.clear();
          await supabase.auth.signOut();
        }}
        className="rounded-full border-3 border-foreground bg-card px-3 py-1 text-xs font-semibold transition-transform hover:-translate-y-0.5"
      >
        Sign out
      </button>
    </div>
  );
}

const LEDGER_URL = "https://divine-fabric-ledger.lovable.app";

const NAV_GROUPS = [
  { label: "Today", items: [{ to: "/", label: "Dashboard", emoji: "✨" }] },
  {
    label: "Stock",
    items: [
      { to: "/materials", label: "Materials", emoji: "🧺" },
      { to: "/colours", label: "Colour grid", emoji: "🎨" },
      { to: "/ready", label: "Ready-made", emoji: "📦" },
    ],
  },
  {
    label: "Make",
    items: [
      { to: "/designs", label: "Designs", emoji: "🦋" },
      { to: "/yield", label: "Yield", emoji: "📐" },
      { to: "/patterns", label: "Patterns", emoji: "✂️" },
    ],
  },
  { label: "Orders", items: [{ to: "/orders", label: "Orders", emoji: "📮" }] },
  {
    label: "Purchases",
    items: [
      { to: "/sync", label: "Ledger & sync", emoji: "🔮" },
      { href: LEDGER_URL, label: "Open Fabric Ledger ↗", emoji: "📒" },
    ],
  },
  {
    label: "More",
    items: [
      { to: "/banners", label: "Banners", emoji: "🖼️" },
      { to: "/settings", label: "Settings", emoji: "⚙️" },
    ],
  },
] as const;

const NAV_LINK =
  "flex shrink-0 items-center gap-2 border-b-4 border-transparent px-3 py-1.5 text-sm font-semibold text-foreground/80 transition-colors hover:bg-accent/30 hover:text-foreground lg:border-b-0 lg:border-l-4 [&.active]:border-accent [&.active]:bg-primary/10 [&.active]:text-primary";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <AppShellInner>{children}</AppShellInner>
    </AuthGate>
  );
}

function AppShellInner({ children }: { children: ReactNode }) {
  const { wrapper, effects } = useActiveWrapper();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      <SeasonWrapper wrapper={wrapper} effects={effects} />

      <aside className="sticky top-0 z-30 border-b-2 border-foreground bg-card/95 backdrop-blur lg:flex lg:h-screen lg:w-56 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r-2">
        <div className="flex items-center gap-3 px-4 py-3 lg:py-6">
          <Link to="/" className="group flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-md border-2 border-foreground bg-primary text-lg text-primary-foreground shadow-pop-sm transition-transform group-hover:rotate-12">
              {wrapper && wrapper.id !== "everyday" ? (
                <span className="block size-7">
                  <WrapperMark id={wrapper.id} />
                </span>
              ) : (
                "✦"
              )}
            </span>
            <span className="font-display text-xl leading-none tracking-tight">
              Divine Perception
              <span className="block text-[10px] tracking-[0.35em] text-muted-foreground">11:11 STOCKROOM</span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-2 lg:hidden">
            <WrapperPicker compact />
            <SessionBadge />
          </div>
        </div>

        <nav className="flex gap-4 overflow-x-auto px-4 pb-3 lg:flex-1 lg:flex-col lg:gap-5 lg:overflow-y-auto lg:pb-4">
          {NAV_GROUPS.map((g) => (
            <div key={g.label} className="flex shrink-0 items-center gap-1 lg:flex-col lg:items-stretch">
              <p className="hidden px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.3em] text-muted-foreground lg:block">
                {g.label}
              </p>
              {g.items.map((n) =>
                "href" in n ? (
                  <a key={n.href} href={n.href} target="_blank" rel="noreferrer" className={NAV_LINK}>
                    <span>{n.emoji}</span>
                    {n.label}
                  </a>
                ) : (
                  <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/" }} className={NAV_LINK}>
                    <span>{n.emoji}</span>
                    {n.label}
                  </Link>
                ),
              )}
            </div>
          ))}
        </nav>

        <div className="hidden space-y-3 border-t-2 border-foreground px-4 py-4 lg:block">
          <WrapperPicker />
          <SessionBadge />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {wrapper && pathname === "/" ? <WrapperHero id={wrapper.id} /> : null}
        <main className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
          <WrapperGarland wrapper={wrapper} />
          {children}
        </main>
        <footer className="mx-auto max-w-7xl px-4 pb-10 pt-4 text-center text-xs text-muted-foreground lg:px-8">
          Divine Perception 11:11 — raw material stockroom · numbers update live for everyone
        </footer>
        {wrapper && effects ? <WrapperCorner id={wrapper.id} /> : null}
      </div>
    </div>
  );
}

export function Panel({
  title,
  emoji,
  children,
  className = "",
}: {
  title?: string;
  emoji?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`border-t-2 border-foreground px-1 pb-2 pt-5 ${className}`}
    >
      {title ? (
        <h2 className="mb-4 font-display text-2xl">
          {emoji ? <span className="mr-2">{emoji}</span> : null}
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone = "primary",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "primary" | "secondary" | "accent" | "destructive";
}) {
  const tones: Record<string, string> = {
    primary: "border-primary",
    secondary: "border-secondary",
    accent: "border-accent",
    destructive: "border-destructive text-destructive",
  };
  return (
    <div className={`animate-pop-in border-l-4 py-1 pl-4 ${tones[tone]}`}>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <p className="font-display text-4xl leading-tight">{value}</p>
      {sub ? <p className="text-xs text-muted-foreground">{sub}</p> : null}
    </div>
  );
}
