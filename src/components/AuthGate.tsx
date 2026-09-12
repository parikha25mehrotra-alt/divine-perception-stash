import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { getTeamCredentials, TEAM_LABEL } from "@/lib/team-auth.functions";

type Status = "loading" | "in" | "out";

function shouldAutoSignIn() {
  if (typeof window === "undefined") return false;
  const embedded = window.self !== window.top;
  const vercel = window.location.hostname.endsWith("vercel.app");
  return embedded || vercel;
}

export function useSession() {
  const [status, setStatus] = useState<Status>("loading");
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!alive) return;
      setEmail(session?.user?.email ?? null);
      if (session) setStatus("in");
    });

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      if (data.session) {
        setEmail(data.session.user.email ?? null);
        setStatus("in");
        return;
      }
      if (shouldAutoSignIn()) {
        try {
          const creds = await getTeamCredentials();
          const { error } = await supabase.auth.signInWithPassword(creds);
          if (!alive) return;
          if (error) throw error;
          setStatus("in");
          return;
        } catch {
          /* fall through to the login screen */
        }
      }
      if (alive) setStatus("out");
    })();

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { status, email };
}

function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) toast.error(error.message);
  }

  async function signInAsTeam() {
    setBusy(true);
    try {
      const creds = await getTeamCredentials();
      const { error } = await supabase.auth.signInWithPassword(creds);
      if (error) throw error;
    } catch (err) {
      toast.error((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <form
        onSubmit={signIn}
        className="w-full max-w-sm rounded-3xl border-4 border-foreground bg-card p-6 shadow-pop"
      >
        <p className="font-display text-3xl leading-tight">Divine Perception</p>
        <p className="mb-6 text-xs tracking-[0.35em] text-muted-foreground">11:11 STOCKROOM</p>

        <label className="mb-1 block text-sm font-semibold">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-3 w-full rounded-xl border-3 border-foreground bg-background px-3 py-2 text-sm"
          required
        />
        <label className="mb-1 block text-sm font-semibold">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-5 w-full rounded-xl border-3 border-foreground bg-background px-3 py-2 text-sm"
          required
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full border-4 border-foreground bg-primary px-5 py-2 font-display text-lg text-primary-foreground shadow-pop transition-transform hover:-translate-y-0.5 disabled:opacity-50"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <button
          type="button"
          onClick={signInAsTeam}
          disabled={busy}
          className="mt-3 w-full rounded-full border-3 border-foreground bg-accent px-5 py-2 text-sm font-semibold transition-transform hover:-translate-y-0.5 disabled:opacity-50"
        >
          Continue as {TEAM_LABEL}
        </button>
      </form>
    </div>
  );
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { status } = useSession();

  if (status === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <p className="animate-pulse font-display text-2xl">Opening the stockroom…</p>
      </div>
    );
  }
  if (status === "out") return <LoginScreen />;
  return <>{children}</>;
}
