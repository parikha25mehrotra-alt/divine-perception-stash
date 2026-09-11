import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const NAV = [
  { to: "/", label: "Dashboard", emoji: "✨" },
  { to: "/materials", label: "Materials", emoji: "🧺" },
  { to: "/designs", label: "Designs", emoji: "🦋" },
  { to: "/orders", label: "Orders", emoji: "📮" },
  { to: "/yield", label: "Yield", emoji: "📐" },
  { to: "/channels", label: "Marketplaces", emoji: "🛒" },
  { to: "/sync", label: "Sync", emoji: "🔮" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10 opacity-70 [background:radial-gradient(circle_at_15%_10%,var(--color-accent)_0%,transparent_45%),radial-gradient(circle_at_85%_0%,var(--color-secondary)_0%,transparent_40%),radial-gradient(circle_at_50%_100%,var(--color-primary)_0%,transparent_45%)]" />
      <header className="sticky top-0 z-30 border-b-4 border-foreground bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link to="/" className="group flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-full border-4 border-foreground bg-primary text-lg shadow-pop transition-transform group-hover:rotate-12">
              ✦
            </span>
            <span className="font-display text-xl leading-none tracking-tight">
              Divine Perception
              <span className="block text-xs tracking-[0.35em] text-muted-foreground">11:11 STOCKROOM</span>
            </span>
          </Link>
          <nav className="ml-auto flex flex-wrap gap-2">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: n.to === "/" }}
                className="rounded-full border-3 border-foreground bg-card px-3 py-1.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 hover:bg-accent [&.active]:bg-primary [&.active]:text-primary-foreground [&.active]:shadow-pop"
              >
                <span className="mr-1">{n.emoji}</span>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 pb-10 pt-4 text-center text-xs text-muted-foreground">
        Divine Perception 11:11 — raw material stockroom · numbers update live for everyone
      </footer>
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
