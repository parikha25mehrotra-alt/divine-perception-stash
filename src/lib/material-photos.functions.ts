import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertTeam } from "@/lib/team-check";

export const listMaterialPhotos = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    assertTeam(context.claims);
    const { listPhotoUrls } = await import("@/lib/material-photos.server");
    return listPhotoUrls();
  });

export const setMaterialPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        material_id: z.number().int().positive(),
        image: z.string().startsWith("data:image/").max(8_000_000),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    assertTeam(context.claims);
    const match = /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(data.image);
    if (!match) throw new Error("That photo couldn't be read.");
    const { storeMaterialPhoto } = await import("@/lib/material-photos.server");
    const bytes = Uint8Array.from(atob(match[2]!), (c) => c.charCodeAt(0));
    await storeMaterialPhoto(data.material_id, bytes, match[1]!);
    return { ok: true };
  });
