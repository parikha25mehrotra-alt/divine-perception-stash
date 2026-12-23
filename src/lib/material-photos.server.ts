// Material photos. Files live in the private "banner-images" bucket under material-photos/,
// and each material's current photo is noted in app_settings as "material_photo:<id>".
// No database changes needed. Server-only (uses the admin client).

const BUCKET = "banner-images";
const KEY_PREFIX = "material_photo:";
const MAX_BYTES = 6_000_000;

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function currentPath(materialId: number): Promise<string | null> {
  const db = await admin();
  const { data } = await db.from("app_settings").select("value").eq("key", `${KEY_PREFIX}${materialId}`).maybeSingle();
  const path = (data?.value as { path?: unknown } | null)?.path;
  return typeof path === "string" ? path : null;
}

/** Save a photo for a material, replacing (and deleting) the old one. */
export async function storeMaterialPhoto(
  materialId: number,
  bytes: Uint8Array,
  contentType: string,
  opts: { onlyIfMissing?: boolean } = {},
): Promise<"saved" | "kept"> {
  if (!contentType.startsWith("image/")) throw new Error("That file isn't a picture.");
  if (bytes.byteLength > MAX_BYTES) throw new Error("Photo is too big (over 6 MB).");
  const old = await currentPath(materialId);
  if (old && opts.onlyIfMissing) return "kept";

  const db = await admin();
  const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  const path = `material-photos/${materialId}-${Date.now()}.${ext}`;
  const { error: upErr } = await db.storage.from(BUCKET).upload(path, bytes, { contentType, upsert: false });
  if (upErr) throw new Error(upErr.message);
  const { error: saveErr } = await db
    .from("app_settings")
    .upsert({ key: `${KEY_PREFIX}${materialId}`, value: { path, at: new Date().toISOString() } });
  if (saveErr) {
    await db.storage.from(BUCKET).remove([path]);
    throw new Error(saveErr.message);
  }
  if (old) await db.storage.from(BUCKET).remove([old]);
  return "saved";
}

// Only fetch pictures from the Ledger's own storage, never from any other address.
function allowedPhotoUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return null;
    if (u.hostname.endsWith(".supabase.co") || u.hostname.endsWith(".lovable.app")) return u;
    return null;
  } catch {
    return null;
  }
}

/** Copy a photo sent by the Ledger. Never throws: a photo problem must not undo a stock transfer. */
export async function copyPhotoFromUrl(materialId: number, raw: string, onlyIfMissing: boolean): Promise<string> {
  const url = allowedPhotoUrl(raw);
  if (!url) return "photo skipped (unknown address)";
  try {
    if (onlyIfMissing && (await currentPath(materialId))) return "photo kept (Stock Pop already has one)";
    const res = await fetch(url, { redirect: "error" });
    if (!res.ok) return `photo not copied (${res.status})`;
    const type = (res.headers.get("content-type") ?? "").split(";")[0]!.trim();
    const bytes = new Uint8Array(await res.arrayBuffer());
    const r = await storeMaterialPhoto(materialId, bytes, type || "image/jpeg", { onlyIfMissing });
    return r === "saved" ? "photo copied" : "photo kept (Stock Pop already has one)";
  } catch (e) {
    return `photo not copied (${e instanceof Error ? e.message : "error"})`;
  }
}

/** A viewable link (valid 1 day) for every material that has a photo. */
export async function listPhotoUrls(): Promise<Record<number, string>> {
  const db = await admin();
  const { data, error } = await db.from("app_settings").select("key, value").like("key", `${KEY_PREFIX}%`);
  if (error) throw new Error(error.message);
  const rows = (data ?? [])
    .map((r) => ({ id: Number(r.key.slice(KEY_PREFIX.length)), path: (r.value as { path?: unknown } | null)?.path }))
    .filter((r): r is { id: number; path: string } => Number.isFinite(r.id) && typeof r.path === "string");
  if (rows.length === 0) return {};
  const { data: signed, error: signErr } = await db.storage
    .from(BUCKET)
    .createSignedUrls(rows.map((r) => r.path), 60 * 60 * 24);
  if (signErr) throw new Error(signErr.message);
  const out: Record<number, string> = {};
  rows.forEach((r, i) => {
    const s = signed?.[i]?.signedUrl;
    if (s) out[r.id] = s;
  });
  return out;
}
