import { createServerFn } from "@tanstack/react-start";

export type FabricLevel = { design: string; main_fabric_cm2: number };

export const WEBHOOK_URL = "https://rose-inventory-garden.lovable.app/api/public/webhooks/fabric-levels";

export const pushFabricLevels = createServerFn({ method: "POST" })
  .inputValidator((input: { levels: FabricLevel[] }) => {
    if (!Array.isArray(input?.levels)) throw new Error("levels must be a list");
    return {
      levels: input.levels
        .filter((l) => l && typeof l.design === "string")
        .map((l) => ({ design: l.design, main_fabric_cm2: Math.max(0, Math.round(Number(l.main_fabric_cm2) || 0)) })),
    };
  })
  .handler(async ({ data }) => {
    const token = process.env["FABRIC_SYNC_TOKEN"];
    if (!token) {
      return { ok: false, status: 0, message: "No sync key saved yet — add it to enable sending." };
    }
    try {
      const res = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Gateway-Auth-Token": token },
        body: JSON.stringify({ levels: data.levels }),
      });
      const text = (await res.text()).slice(0, 300);
      return { ok: res.ok, status: res.status, message: res.ok ? "Delivered" : text || res.statusText };
    } catch (e) {
      return { ok: false, status: 0, message: (e as Error).message };
    }
  });
