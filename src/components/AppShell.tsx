import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { AuthGate, useSession } from "@/components/AuthGate";
import { supabase } from "@/integrations/supabase/client";
import { TEAM_EMAIL, TEAM_LABEL } from "@/lib/team-auth.functions";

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

const NAV = [
  { to: "/", label: "Dashboard", emoji: "✨" },
  { to: "/materials", label: "Materials", emoji: "🧺" },
  { to: "/colours", label: "Colour grid", emoji: "🎨" },
  { to: "/designs", label: "Designs", emoji: "🦋" },
  { to: "/orders", label: "Orders", emoji: "📮" },
    { to: "/ready", label: "Ready-made", emoji: "📦" },
  { to: "/yield", label: "Yield", emoji: "📐" },
  { to: "/patterns", label: "Patterns", emoji: "✂️" },
  { to: "/banners", label: "Banners", emoji: "🖼️" },
  { to: "/sync", label: "Sync", emoji: "🔮" },
  { to: "/settings", label: "Settings", emoji: "⚙️" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <AppShellInner>{children}</AppShellInner>
    </AuthGate>
  );
}

function AppShellInner({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      <div className="pointer-events-none fixed inset-0 -z-10 opacity-60 [background:radial-gradient(circle_at_15%_10%,var(--color-accent)_0%,transparent_40%),radial-gradient(circle_at_85%_0%,var(--color-secondary)_0%,transparent_40%),radial-gradient(circle_at_50%_100%,var(--color-primary)_0%,transparent_45%)]" />

      <aside className="sticky top-0 z-30 border-b-4 border-foreground bg-card/95 backdrop-blur lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r-4">
        <div className="flex items-center gap-3 px-4 py-3 lg:py-6">
          <Link to="/" className="group flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-full border-4 border-foreground bg-primary text-lg text-primary-foreground shadow-pop-sm transition-transform group-hover:rotate-12">
              ✦
            </span>
            <span className="font-display text-xl leading-none tracking-tight">
              Divine Perception
              <span className="block text-[10px] tracking-[0.35em] text-muted-foreground">11:11 STOCKROOM</span>
            </span>
          </Link>
          <div className="ml-auto lg:hidden">
            <SessionBadge />
          </div>
        </div>

        <nav className="flex gap-2 overflow-x-auto px-4 pb-3 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:pb-4">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              className="flex shrink-0 items-center gap-2 rounded-2xl border-3 border-foreground bg-card px-3 py-2 text-sm font-semibold transition-transform hover:translate-x-0.5 hover:bg-accent [&.active]:bg-primary [&.active]:text-primary-foreground [&.active]:shadow-pop-sm"
            >
              <span>{n.emoji}</span>
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="hidden border-t-4 border-foreground px-4 py-4 lg:block">
          <SessionBadge />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <main className="mx-auto max-w-7xl px-4 py-8 lg:px-8">{children}</main>
        <footer className="mx-auto max-w-7xl px-4 pb-10 pt-4 text-center text-xs text-muted-foreground lg:px-8">
          Divine Perception 11:11 — raw material stockroom · numbers update live for everyone
        </footer>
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
      className={`rounded-3xl border-4 border-foreground bg-card p-5 shadow-pop ${className}`}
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
    primary: "bg-primary text-primary-foreground",
    secondary: "bg-secondary text-secondary-foreground",
    accent: "bg-accent text-accent-foreground",
    destructive: "bg-destructive text-destructive-foreground",
  };
  return (
    <div
      className={`animate-pop-in rounded-3xl border-4 border-foreground p-4 shadow-pop transition-transform hover:-translate-y-1 ${tones[tone]}`}
    >
      <p className="text-xs font-bold uppercase tracking-widest opacity-80">{label}</p>
      <p className="font-display text-3xl leading-tight">{value}</p>
      {sub ? <p className="text-xs opacity-80">{sub}</p> : null}
    </div>
  );
}
