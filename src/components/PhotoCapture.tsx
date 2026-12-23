import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type ButtonHTMLAttributes } from "react";
import { dataUrlToBlob, enhancePhoto, toDataUrl, type PhotoKind } from "@/lib/photo/enhance";
import { polishPhoto } from "@/lib/photo.functions";

// Same camera pop-up as the Divine Fabric Ledger.
// Camera + clean-up in one pop-up. The camera runs inside the app, so nothing is saved to the
// phone's gallery or the laptop's downloads: photos live in memory until you pick one, and only
// that one is handed back (for uploading). Everything else is dropped when the pop-up closes.

export type PhotoResult = { blob: Blob };

type Version = "original" | "fixed" | "ai";

function useObjectUrl(blob: Blob | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

export function PhotoCapture({
  open,
  title,
  defaultKind,
  onClose,
  onDone,
}: {
  open: boolean;
  title: string;
  defaultKind: PhotoKind;
  onClose: () => void;
  onDone: (result: PhotoResult) => Promise<void> | void;
}) {
  const polishFn = useServerFn(polishPhoto);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const [kind, setKind] = useState<PhotoKind>(defaultKind);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [original, setOriginal] = useState<Blob | null>(null);
  const [fixed, setFixed] = useState<Blob | null>(null);
  const [ai, setAi] = useState<Blob | null>(null);
  const [pick, setPick] = useState<Version>("fixed");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const originalUrl = useObjectUrl(original);
  const fixedUrl = useObjectUrl(fixed);
  const aiUrl = useObjectUrl(ai);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  function reset() {
    stopCamera();
    setOriginal(null);
    setFixed(null);
    setAi(null);
    setPick("fixed");
    setBusy(null);
    setNote(null);
    setCameraError(null);
  }

  // Fresh start each time the pop-up opens; drop every photo when it closes.
  useEffect(() => {
    if (open) setKind(defaultKind);
    else reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultKind]);

  // Live camera while no photo has been taken yet.
  useEffect(() => {
    if (!open || original) return;
    let cancelled = false;
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("This browser can't open the camera here. Choose a photo instead.");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      })
      .catch((e: unknown) => {
        const denied = e instanceof DOMException && e.name === "NotAllowedError";
        setCameraError(
          denied
            ? "Camera permission was blocked. Allow the camera for this site in your browser settings, or choose a photo instead."
            : "No camera found. Choose a photo instead.",
        );
      });
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, original, facing]);

  async function process(photo: Blob, k: PhotoKind) {
    setFixed(null);
    setAi(null);
    setPick("fixed");
    setNote(null);
    setBusy(k === "fabric" ? "Evening out the light…" : "Cutting out the item…");
    try {
      const out = await enhancePhoto(photo, k, (msg) => setBusy(msg));
      setFixed(out.blob);
      if (out.note) setNote(out.note);
      setBusy(null);
    } catch (e) {
      setBusy(null);
      setPick("original");
      setNote(`Couldn't clean up this photo (${e instanceof Error ? e.message : "unknown error"}). You can still use the original.`);
    }
  }

  async function capture() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    stopCamera();
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.92));
    if (!blob) return;
    setOriginal(blob);
    void process(blob, kind);
  }

  function choose(file: File) {
    stopCamera();
    setOriginal(file);
    void process(file, kind);
  }

  async function aiPolish() {
    const base = fixed ?? original;
    if (!base) return;
    setBusy("✨ Polishing with free AI (can take up to a minute)…");
    setNote(null);
    try {
      const image = await toDataUrl(base, 1024);
      const res = await polishFn({ data: { image, kind } });
      setAi(await dataUrlToBlob(res.image));
      setPick("ai");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "AI polish failed. Use the on-device photo instead.");
    } finally {
      setBusy(null);
    }
  }

  async function use() {
    const chosen = pick === "ai" ? ai : pick === "fixed" ? fixed : original;
    if (!chosen) return;
    setBusy("Saving photo…");
    try {
      await onDone({ blob: chosen });
      onClose();
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Could not save the photo.");
      setBusy(null);
    }
  }

  if (!open) return null;

  const tiles: { id: Version; label: string; url: string | null }[] = [
    { id: "original", label: "Original", url: originalUrl },
    { id: "fixed", label: kind === "fabric" ? "Cleaned" : "On white", url: fixedUrl },
    ...(aiUrl ? [{ id: "ai" as const, label: "✨ AI polish", url: aiUrl }] : []),
  ];

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/60 p-3" role="dialog" aria-modal="true">
      <div className="max-h-[95vh] w-full max-w-2xl overflow-auto rounded-3xl border-4 border-foreground bg-card p-4 shadow-pop">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold">📸 {title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg border-2 border-foreground bg-card px-2 py-1 text-xs font-bold shadow-pop-sm"
          >
            Close
          </button>
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          {(["fabric", "item"] as const).map((k) => (
            <button
              key={k}
              onClick={() => {
                setKind(k);
                if (original) void process(original, k);
              }}
              disabled={!!busy}
              className={`rounded-full border-2 border-foreground px-3 py-1 text-xs font-extrabold ${kind === k ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              {k === "fabric" ? "🧵 Fabric close-up" : "⚪ Item on white"}
            </button>
          ))}
        </div>

        {!original ? (
          <div className="grid gap-3">
            {cameraError ? (
              <p className="rounded-xl border-4 border-foreground bg-accent px-3 py-2 text-sm font-bold">{cameraError}</p>
            ) : (
              <div className="relative overflow-hidden rounded-2xl border-4 border-foreground bg-foreground">
                <video ref={videoRef} playsInline muted className="aspect-square w-full object-cover" />
                {/* Shows the square that becomes the thumbnail */}
                <div className="pointer-events-none absolute inset-[7.5%] rounded-xl border-2 border-dashed border-white/80" />
              </div>
            )}
            <p className="text-xs font-semibold text-muted-foreground">
              {kind === "fabric"
                ? "Tip: lay the fabric flat in daylight and fill the dashed square."
                : "Tip: put the item on a plain surface with some space around it."}
            </p>
            <div className="flex flex-wrap gap-2">
              {!cameraError && <Btn onClick={capture}>📸 Take photo</Btn>}
              {!cameraError && (
                <Btn variant="card" onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))}>
                  🔄 Switch camera
                </Btn>
              )}
              <Btn variant="secondary" onClick={() => galleryRef.current?.click()}>
                🖼️ Choose from gallery
              </Btn>
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className={`grid gap-2 ${tiles.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
              {tiles.map((t) => (
                <button
                  key={t.id}
                  onClick={() => t.url && setPick(t.id)}
                  disabled={!t.url}
                  className={`overflow-hidden rounded-2xl border-4 text-left ${pick === t.id ? "border-primary ring-4 ring-primary/40" : "border-foreground"}`}
                >
                  <div className="grid aspect-square place-items-center bg-white">
                    {t.url ? (
                      <img src={t.url} alt={t.label} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xs font-bold text-muted-foreground">Working…</span>
                    )}
                  </div>
                  <p className="bg-card px-2 py-1 text-xs font-extrabold">
                    {pick === t.id ? "✅ " : ""}
                    {t.label}
                  </p>
                </button>
              ))}
            </div>

            {busy && <p className="rounded-xl border-2 border-foreground bg-accent px-3 py-1.5 text-xs font-bold">{busy}</p>}
            {note && <p className="rounded-xl border-2 border-foreground bg-secondary px-3 py-1.5 text-xs font-bold">{note}</p>}

            <div className="flex flex-wrap gap-2">
              <Btn onClick={use} disabled={!!busy || (pick === "fixed" && !fixed)}>
                Use this photo
              </Btn>
              <Btn variant="accent" onClick={aiPolish} disabled={!!busy || !original}>
                ✨ AI polish (free)
              </Btn>
              <Btn
                variant="card"
                onClick={() => {
                  setOriginal(null);
                  setFixed(null);
                  setAi(null);
                  setNote(null);
                              }}
                disabled={!!busy}
              >
                Retake
              </Btn>
            </div>
          </div>
        )}

        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) choose(f);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

function Btn({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "accent" | "card" }) {
  const colours = {
    primary: "bg-primary text-primary-foreground",
    secondary: "bg-secondary text-secondary-foreground",
    accent: "bg-accent text-accent-foreground",
    card: "bg-card",
  }[variant];
  return (
    <button
      type="button"
      {...props}
      className={`rounded-full border-4 border-foreground px-4 py-2 text-sm font-bold shadow-pop-sm transition-transform hover:-translate-y-0.5 disabled:opacity-40 ${colours} ${className}`}
    />
  );
}
