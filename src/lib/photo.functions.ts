import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertTeam } from "@/lib/team-check";

// "✨ AI polish" for photos (same as the Divine Fabric Ledger). Optional: without the
// POLLINATIONS_KEY secret the app keeps the free on-device photo.
// Uses a free Pollinations model (your free Pollinations credit), never Lovable credits.
// Optional override: POLLINATIONS_MODEL.

const POLLINATIONS_EDIT_URL = "https://gen.pollinations.ai/v1/images/edits";
const DEFAULT_POLLINATIONS_MODEL = "microsoft/mai-image-2.7-flash"; // a free (not paid-only) edit model

const photoInput = z.object({
  image: z.string().startsWith("data:image/").max(4_000_000),
  kind: z.enum(["fabric", "item"]),
});

const PROMPTS = {
  fabric:
    "Edit this photo, don't create a new one. Keep this exact fabric: the same colour, the same print or pattern at the same scale, the same weave and texture. " +
    "Smooth out creases and wrinkles so it lies perfectly flat, light it evenly with soft daylight and no shadows, and let the fabric fill the whole square frame, seen straight from above. " +
    "Do not add objects, text, logos or new patterns, and do not change the colour.",
  item:
    "Edit this product photo, don't create a new one. Keep the exact same item with the same shape, colour, size and finish. " +
    "Place it centred on a pure white (#FFFFFF) background with soft, even studio lighting and only a faint shadow. Do not add anything.",
} as const;

export const polishPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => photoInput.parse(input))
  .handler(async ({ data, context }) => {
    assertTeam(context.claims);
    const key = process.env["POLLINATIONS_KEY"];
    if (!key) throw new Error("AI polish needs the POLLINATIONS_KEY secret. Your on-device photo is still fine to use.");

    const res = await fetch(POLLINATIONS_EDIT_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env["POLLINATIONS_MODEL"] || DEFAULT_POLLINATIONS_MODEL,
        prompt: PROMPTS[data.kind],
        image: data.image,
        n: 1,
        size: "1024x1024",
        response_format: "b64_json",
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      data?: { b64_json?: string; url?: string }[];
      error?: { message?: string } | string;
    };
    if (!res.ok) {
      const msg = typeof json.error === "string" ? json.error : json.error?.message;
      if (res.status === 402 || /balance|credit|pollen/i.test(msg ?? ""))
        throw new Error("Your free Pollinations credit has run out for now. Use the on-device photo instead.");
      throw new Error(`AI polish failed (${res.status}${msg ? `: ${msg}` : ""}). Use the on-device photo instead.`);
    }
    const first = json.data?.[0];
    if (first?.b64_json) return { image: `data:image/png;base64,${first.b64_json}` };
    if (first?.url) {
      const img = await fetch(first.url);
      if (!img.ok) throw new Error("AI polish returned no picture.");
      const type = img.headers.get("content-type") ?? "image/png";
      const b64 = Buffer.from(await img.arrayBuffer()).toString("base64");
      return { image: `data:${type};base64,${b64}` };
    }
    throw new Error("AI polish returned no picture.");
  });
