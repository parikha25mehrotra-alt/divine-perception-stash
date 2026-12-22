import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useDesigns, useMaterials, useSyncLog } from "@/lib/inventory-store";
import { pushFabricLevels, WEBHOOK_URL } from "@/lib/fabric-sync.functions";
import { LedgerInbox } from "@/components/LedgerInbox";

export const Route = createFileRoute("/sync")({
  head: () => ({
    meta: [
      { title: "Sync · Divine Perception 11:11 Stockroom" },
      {
        name: "description",
        content: "Send live main-fabric levels to the Divine Perception sales site and see every delivery.",
      },
      { property: "og:title", content: "Sync · Divine Perception 11:11 Stockroom" },
      { property: "og:description", content: "Send live fabric levels to your sales site." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SyncPage,
});

function SyncPage() {
  const { data: designs = [] } = useDesigns();
  const { data: materials = [] } = useMaterials();
  const { data: log = [] } = useSyncLog();
  const qc = useQueryClient();
  const send = useServerFn(pushFabricLevels);
    // Every purchase the Fabric Ledger sends is receipted in app_settings as "ledger_transfer:<key>".
  const { data: ledgerIn = [] } = useQuery({
    queryKey: ["ledger_transfers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_settings")
        .select("key, value")
        .like("key", "ledger_transfer:%");
      if (error) throw error;
      return (data ?? [])
        .map((r) => {
          const v = (r.value ?? {}) as {
            state?: string;
            at?: string;
            response?: { name?: string; quantity?: number };
          };
          return {
            key: r.key.replace("ledger_transfer:", ""),
            state: v.state ?? "pending",
            at: v.at ?? "",
            name: v.response?.name ?? "—",
            quantity: v.response?.quantity,
          };
        })
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 25);
    },
  });

  const levels = designs
    .filter((d) => d.active)
    .map((d) => ({
      design: d.name,
      main_fabric_cm2: Math.round(Number(materials.find((m) => m.id === d.main_fabric_id)?.quantity ?? 0)),
    }));

  const push = useMutation({
    mutationFn: async () => {
      const result = await send({ data: { levels } });
      await (supabase as any).from("sync_log").insert({
        direction: "push",
        status: result.ok ? "success" : "failed",
        http_status: result.status || null,
        levels_count: levels.length,
        message: result.message,
      });
      return result;
    },
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["sync_log"] });
      r.ok ? toast.success("Fabric levels sent") : toast.error(r.message);
    },
  });

  const pullUrl =
    typeof window !== "undefined" ? `${window.location.origin}/api/public/fabric-levels` : "/api/public/fabric-levels";

  return (
    <AppShell>
            <h1 className="mb-1 font-display text-4xl">Ledger & sync</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Purchases flow in from the{" "}
        <a href="https://divine-fabric-ledger.lovable.app" target="_blank" rel="noreferrer" className="underline">
          Fabric Ledger
        </a>
        ; fabric levels flow out to the sales site. Fix stock mistakes here in Stock Pop, not by resending from the
        Ledger.
      </p>

            <LedgerInbox />
      
      <Panel title="From the Fabric Ledger" emoji="📒" className="mb-6">
        {ledgerIn.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing received yet. Send an item from the Ledger and it will appear here.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="py-2">Received</th>
                <th>Material</th>
                <th>Stock after</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {ledgerIn.map((t) => (
                <tr key={t.key}>
                  <td className="py-2 text-xs text-muted-foreground">
                    {t.at ? new Date(t.at).toLocaleString() : "—"}
                  </td>
                  <td className="font-semibold">{t.name}</td>
                  <td className="text-xs">{t.quantity != null ? Math.round(t.quantity).toLocaleString() : "new"}</td>
                  <td className="text-xs">{t.state === "done" ? "✓ added" : "⏳ stuck — check the material"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Send now" emoji="🚀">
          <p className="text-sm">
            Delivers to <span className="break-all font-mono text-xs">{WEBHOOK_URL}</span> with your secret key.
          </p>
          <button
            onClick={() => push.mutate()}
            disabled={push.isPending || levels.length === 0}
            className="mt-4 rounded-full border-4 border-foreground bg-primary px-5 py-2 font-display text-lg text-primary-foreground shadow-pop transition-transform hover:-translate-y-0.5 disabled:opacity-50"
          >
            {push.isPending ? "Sending…" : `Send ${levels.length} fabric levels`}
          </button>
          <p className="mt-4 text-sm">
            Backup list (checked automatically every 15 minutes):
            <br />
            <a href={pullUrl} className="break-all font-mono text-xs underline">
              {pullUrl}
            </a>
          </p>
        </Panel>

        <Panel title="Exactly what gets sent" emoji="📦">
          <pre className="max-h-72 overflow-auto rounded-xl border-3 border-foreground bg-background p-3 text-xs">
            {JSON.stringify({ levels }, null, 2)}
          </pre>
        </Panel>
      </div>

      <Panel title="Delivery log" emoji="📖" className="mt-6">
        {log.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing sent yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {log.map((l) => (
              <li
                key={l.id}
                className={`flex flex-wrap items-center gap-3 rounded-xl border-3 border-foreground px-3 py-2 ${
                  l.status === "success" ? "bg-secondary/30" : "bg-destructive/15"
                }`}
              >
                <span className="font-bold">{l.status === "success" ? "✓ sent" : "✕ failed"}</span>
                <span className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString()}</span>
                <span className="text-xs">{l.levels_count} designs</span>
                <span className="ml-auto text-xs">{l.message}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </AppShell>
  );
}
