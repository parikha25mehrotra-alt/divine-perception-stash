import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell, Panel } from "@/components/AppShell";
import { streamImage } from "@/lib/stream-image";
import {
  useAddBanner,
  useBannerLibrary,
  useBannerSignedUrl,
  useDeleteBanner,
  useUpdateBanner,
  type BannerItem,
} from "@/lib/inventory-store";
import { BannerImage, BannerViewer, FRAMING_OPTIONS, type ViewerItem } from "@/components/BannerViewer";

export const Route = createFileRoute("/banners")({
  head: () => ({
    meta: [
      { title: "Banner studio · Divine Perception 11:11 Stockroom" },
      {
        name: "description",
        content: "Generate fresh cartoon banner artwork with a prompt and keep it in your banner library for rotation.",
      },
      { property: "og:title", content: "Banner studio · Divine Perception 11:11 Stockroom" },
      { property: "og:description", content: "Generate new home-page banners and manage the ones you keep." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BannerStudio,
});

const IDEAS = [
  "Cartoon lingerie atelier with pastel dress forms and fabric rolls",
  "Floating ribbons, rings, sliders and thread spools",
  "Packing table with gold bags, red bags and gift boxes",
  "Illustrated fabric shop full of rolls and thread",
];

function BannerStudio() {
  const { data: library = [], isLoading } = useBannerLibrary();
  const add = useAddBanner();
  const update = useUpdateBanner();
  const remove = useDeleteBanner();

  const [prompt, setPrompt] = useState(IDEAS[0] ?? "");
  const [dataUrl, setDataUrl] = useState("");
  const [final, setFinal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewer, setViewer] = useState<{ items: ViewerItem[]; index: number } | null>(null);
  const libraryItems: ViewerItem[] = library.map((b) => ({ path: b.path, caption: b.prompt }));

  async function generate() {
    setBusy(true);
    setError(null);
    setDataUrl("");
    setFinal(false);
    try {
      await streamImage("/api/generate-image", { prompt }, (url, isFinal) => {
        setDataUrl(url);
        setFinal(isFinal);
      });
    } catch (e) {
      setError((e as Error).message || "Banner could not be generated");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!dataUrl || !final) return;
    try {
      const blob = await (await fetch(dataUrl)).blob();
      await add.mutateAsync({
        blob,
        prompt: prompt.trim(),
        filename: `banner-${Date.now()}.png`,
        contentType: blob.type || "image/png",
      });
      toast.success("Banner saved to your library");
      setDataUrl("");
      setFinal(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pick an image file");
      return;
    }
    try {
      await add.mutateAsync({
        blob: file,
        prompt: file.name.replace(/\.[^.]+$/, ""),
        filename: file.name,
        contentType: file.type,
      });
      toast.success("Banner uploaded and added to the rotation");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function replace(id: string, caption: string, file: File | undefined) {
    if (!file) return;
    try {
      await add.mutateAsync({ blob: file, prompt: caption, filename: file.name, contentType: file.type });
      await remove.mutateAsync(id);
      toast.success("Banner replaced");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <AppShell>
      <h1 className="mb-1 font-display text-4xl">Banner studio</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        Describe a scene and we’ll draw a fresh cartoon banner. Save the ones you love — every saved banner joins
        the home-page rotation.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Create a banner" emoji="🎨">
          <label className="mb-3 block text-sm font-semibold">
            What should it show?
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              className="mt-1 w-full rounded-xl border-3 border-foreground bg-background px-3 py-2 text-sm"
              placeholder="Cartoon lingerie atelier, pastel pinks and teals, thick outlines…"
            />
          </label>
          <div className="mb-3 flex flex-wrap gap-2">
            {IDEAS.map((idea) => (
              <button
                key={idea}
                onClick={() => setPrompt(idea)}
                className="rounded-full border-3 border-foreground bg-card px-3 py-1 text-xs font-semibold hover:bg-accent"
              >
                {idea.slice(0, 30)}…
              </button>
            ))}
          </div>
          <button
            onClick={generate}
            disabled={busy || prompt.trim().length < 4}
            className="rounded-full border-4 border-foreground bg-primary px-5 py-2 font-display text-lg text-primary-foreground shadow-pop transition-transform hover:-translate-y-0.5 disabled:opacity-50"
          >
            {busy ? "Painting…" : "Generate banner"}
          </button>
          {error ? (
            <p className="mt-3 rounded-xl border-3 border-foreground bg-destructive/10 px-3 py-2 text-sm font-semibold">
              {error}
            </p>
          ) : null}
          <div className="mt-5 border-t-4 border-dashed border-foreground/30 pt-4">
            <p className="mb-2 text-sm font-semibold">Or upload your own banner</p>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border-4 border-foreground bg-accent px-5 py-2 font-display text-lg text-accent-foreground shadow-pop transition-transform hover:-translate-y-0.5">
              {add.isPending ? "Uploading…" : "⬆ Upload image"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={add.isPending}
                onChange={(e) => {
                  void upload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <p className="mt-2 text-xs text-muted-foreground">Wide images work best (about 3:1, e.g. 1800 × 600).</p>
          </div>
        </Panel>

        <Panel title="Preview & save" emoji="🖼️">
          {dataUrl ? (
            <div className="space-y-3">
              <button
                type="button"
                title="View full screen"
                onClick={() => final && setViewer({ items: [{ src: dataUrl, caption: prompt }], index: 0 })}
                className="block w-full"
              >
                <img
                  src={dataUrl}
                  alt="Generated banner preview"
                  className={`w-full rounded-2xl border-4 border-foreground ${final ? "cursor-zoom-in" : "blur-xl"}`}
                />
              </button>
              <button
                onClick={save}
                disabled={!final || add.isPending}
                className="rounded-full border-4 border-foreground bg-secondary px-5 py-2 font-display text-lg text-secondary-foreground shadow-pop disabled:opacity-50"
              >
                {add.isPending ? "Saving…" : "Save to banner library"}
              </button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Your generated picture shows up here before you decide to keep it.
            </p>
          )}
        </Panel>
      </div>

      <Panel title="Banner library" emoji="📚" className="mt-6">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading your banners…</p>
        ) : library.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing saved yet. The four built-in scenes keep the home page company until you add your own.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {library.map((b, i) => (
              <div key={b.id} className="rounded-2xl border-4 border-foreground bg-background p-3 shadow-pop-sm">
                <BannerThumb
                  path={b.path}
                  prompt={b.prompt}
                  framing={b.framing}
                  onOpen={() => setViewer({ items: libraryItems, index: i })}
                />
                <select
                  aria-label="How it fits the home banner"
                  value={b.framing ?? "center"}
                  onChange={(e) =>
                    update.mutate({ id: b.id, patch: { framing: e.target.value as NonNullable<BannerItem["framing"]> } })
                  }
                  className="mt-2 w-full rounded-md border-2 border-foreground bg-card px-2 py-1 text-xs"
                >
                  {FRAMING_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <input
                  defaultValue={b.prompt}
                  aria-label="Banner caption"
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v !== b.prompt) update.mutate({ id: b.id, patch: { prompt: v } }, { onSuccess: () => toast.success("Caption saved") });
                  }}
                  className="mt-2 w-full rounded-lg border-3 border-foreground bg-card px-2 py-1 text-xs"
                />
                <div className="mt-2 flex items-center gap-2">
                  <label className="flex items-center gap-1 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={b.inRotation}
                      onChange={(e) => update.mutate({ id: b.id, patch: { inRotation: e.target.checked } })}
                    />
                    Rotate
                  </label>
                  <label className="ml-auto cursor-pointer rounded-full border-3 border-foreground bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground">
                    Replace
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void replace(b.id, b.prompt, e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    onClick={() => {
                      if (!confirm("Delete this banner?")) return;
                      remove.mutate(b.id, {
                        onSuccess: () => toast.success("Banner removed"),
                        onError: (e) => toast.error((e as Error).message),
                      });
                    }}
                    className="rounded-full border-3 border-foreground bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {viewer ? (
        <BannerViewer
          items={viewer.items}
          index={viewer.index}
          onIndex={(index) => setViewer((v) => (v ? { ...v, index } : v))}
          onClose={() => setViewer(null)}
        />
      ) : null}
    </AppShell>
  );
}

function BannerThumb({
  path,
  prompt,
  framing,
  onOpen,
}: {
  path: string;
  prompt: string;
  framing?: BannerItem["framing"] | undefined;
  onOpen: () => void;
}) {
  const { data: url, isError } = useBannerSignedUrl(path);
  return (
    <button
      type="button"
      onClick={onOpen}
      title="View full screen"
      className="relative block aspect-[3/1] w-full cursor-zoom-in overflow-hidden rounded-xl bg-muted"
    >
      {url ? (
        <BannerImage src={url} alt={prompt.slice(0, 60)} framing={framing} />
      ) : (
        <span className={`absolute inset-0 ${isError ? "" : "animate-pulse"}`} />
      )}
      <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1.5 text-[10px] font-bold text-white">⤢ View</span>
    </button>
  );
}
