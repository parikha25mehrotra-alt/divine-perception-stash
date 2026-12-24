import { useEffect, useState } from "react";
import { useMaterialPhotos } from "@/components/MaterialThumb";
import type { MaterialRow } from "@/lib/inventory-store";

/**
 * A material's photo for reading (no camera). Falls back to its colour swatch.
 * Tap it to see the photo large. Photos are taken on the Materials page or come from the Ledger.
 */
export function MaterialPhoto({
  m,
  size = "h-10 w-10",
  className = "",
}: {
  m?: MaterialRow | null;
  size?: string;
  className?: string;
}) {
  const { data: photos } = useMaterialPhotos();
  const [big, setBig] = useState(false);

  useEffect(() => {
    if (!big) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setBig(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [big]);

  if (!m) {
    return <span aria-hidden className={`${size} shrink-0 rounded-lg border-2 border-dashed border-foreground/30 ${className}`} />;
  }
  const url = photos?.[m.id];
  const fabric = m.unit === "cm2" || m.category.endsWith("fabric");

  if (!url) {
    return (
      <span
        title={m.name}
        aria-hidden
        className={`${size} shrink-0 rounded-lg border-2 border-foreground ${className}`}
        style={{ backgroundColor: m.color_hex ?? "transparent" }}
      />
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setBig(true)}
        title={`${m.name} · tap to enlarge`}
        aria-label={`See photo of ${m.name}`}
        className={`${size} shrink-0 overflow-hidden rounded-lg border-2 border-foreground bg-white ${className}`}
      >
        <img src={url} alt="" loading="lazy" className={`h-full w-full ${fabric ? "object-cover" : "object-contain"}`} />
      </button>
      {big ? (
        <div
          role="dialog"
          aria-label={m.name}
          onClick={() => setBig(false)}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-foreground/80 p-6"
        >
          <img src={url} alt={m.name} className="max-h-[80vh] max-w-full rounded-xl border-4 border-background bg-white object-contain" />
          <p className="font-display text-lg text-background">{m.name}</p>
        </div>
      ) : null}
    </>
  );
}
