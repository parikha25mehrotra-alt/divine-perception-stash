import { useEffect, useRef, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useBannerSignedUrl, type BannerItem } from "@/lib/inventory-store";

export type BannerFraming = NonNullable<BannerItem["framing"]>;

export const FRAMING_OPTIONS: { value: BannerFraming; label: string }[] = [
  { value: "center", label: "Fill · keep the middle" },
  { value: "top", label: "Fill · keep the top" },
  { value: "bottom", label: "Fill · keep the bottom" },
  { value: "whole", label: "Show the whole picture" },
];

const FIT: Record<BannerFraming, string> = {
  center: "object-cover object-center",
  top: "object-cover object-top",
  bottom: "object-cover object-bottom",
  whole: "object-contain",
};

/** A banner image inside a `relative overflow-hidden` box, cropped the way you chose. */
export function BannerImage({
  src,
  alt,
  framing = "center",
}: {
  src: string;
  alt: string;
  framing?: BannerFraming | undefined;
}) {
  return (
    <>
      {framing === "whole" ? (
        // Soft blurred copy fills the empty sides so "whole picture" never looks letterboxed.
        <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-2xl" />
      ) : null}
      <img src={src} alt={alt} className={`absolute inset-0 h-full w-full ${FIT[framing]}`} />
    </>
  );
}

export type ViewerItem = { src?: string; path?: string; caption: string };

/** Full-screen preview. Arrow keys move between banners, Esc closes. */
export function BannerViewer({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: ViewerItem[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const item = items[index];
  const { data: signed } = useBannerSignedUrl(item && !item.src ? (item.path ?? null) : null);
  const url = item?.src ?? signed;
  const many = items.length > 1;
  const go = (step: number) => onIndex((index + step + items.length) % items.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (many && e.key === "ArrowRight") go(1);
      if (many && e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = before;
    };
  });

  if (!item || typeof document === "undefined") return null;

  const stop = (e: MouseEvent) => e.stopPropagation();
  const btn = "rounded-md border-2 border-white/70 px-3 py-1 text-sm font-semibold hover:bg-white/15";

  return createPortal(
    <div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label="Banner preview"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex flex-col bg-black/95 text-white"
    >
      <div className="flex flex-wrap items-center gap-2 p-3" onClick={stop}>
        <p className="min-w-0 flex-1 truncate text-sm">{item.caption}</p>
        {many ? (
          <span className="text-xs opacity-70">
            {index + 1} / {items.length}
          </span>
        ) : null}
        <button type="button" className={btn} onClick={() => void box.current?.requestFullscreen?.()}>
          ⛶ Full screen
        </button>
        {url ? (
          <a href={url} target="_blank" rel="noreferrer" className={btn}>
            Open original ↗
          </a>
        ) : null}
        <button type="button" className={btn} onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4">
        {url ? (
          <img src={url} alt={item.caption} onClick={stop} className="max-h-full max-w-full object-contain" />
        ) : (
          <p className="text-sm opacity-70">Loading…</p>
        )}
        {many ? (
          <>
            <button
              type="button"
              aria-label="Previous banner"
              onClick={(e) => {
                stop(e);
                go(-1);
              }}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-4 py-3 text-2xl hover:bg-white/30"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next banner"
              onClick={(e) => {
                stop(e);
                go(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-4 py-3 text-2xl hover:bg-white/30"
            >
              ›
            </button>
          </>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
