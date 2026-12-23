import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  DEFAULT_WRAPPER_SETTING,
  WRAPPERS,
  resolveWrapper,
  useSaveWrapperSetting,
  useWrapperSetting,
  type Wrapper,
} from "@/lib/wrappers";
import { ART, FallPiece, WrapperGarlandArt } from "@/components/WrapperArt";

/** The wrapper in use right now (null until the page has loaded in the browser). */
export function useActiveWrapper() {
  const { data } = useWrapperSetting();
  const [wrapper, setWrapper] = useState<Wrapper | null>(null);
  useEffect(() => {
    if (data) setWrapper(resolveWrapper(data));
  }, [data]);
  return { wrapper, effects: data?.effects ?? true };
}

/** Puts the wrapper's colours on the page and drops its paper pieces down the screen. */
export function SeasonWrapper({ wrapper, effects }: { wrapper: Wrapper | null; effects: boolean }) {
  useEffect(() => {
    const el = document.documentElement;
    if (wrapper && wrapper.id !== "everyday") el.setAttribute("data-wrapper", wrapper.id);
    else el.removeAttribute("data-wrapper");
  }, [wrapper]);

  const kind = wrapper ? ART[wrapper.id]?.fall : undefined;
  const pieces = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: (i * 37 + 11) % 100,
        duration: 10 + ((i * 7) % 9),
        delay: (i * 3.1) % 14,
        size: 0.9 + ((i * 5) % 6) / 10,
      })),
    [],
  );

  if (!effects || !kind) return null;
  return (
    <div aria-hidden className="wrapper-fall pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {pieces.map((f, i) => (
        <span
          key={i}
          style={{
            left: `${f.left}%`,
            width: `${f.size}rem`,
            height: `${f.size}rem`,
            animationDuration: `${f.duration}s`,
            animationDelay: `-${f.delay}s`,
          }}
        >
          <FallPiece kind={kind} i={i} />
        </span>
      ))}
    </div>
  );
}

export function WrapperGarland({ wrapper }: { wrapper: Wrapper | null }) {
  if (!wrapper || wrapper.id === "everyday") return null;
  return <WrapperGarlandArt id={wrapper.id} />;
}

/** Dropdown to choose the wrapper. The choice is shared by everyone on the team. */
export function WrapperPicker({ compact = false }: { compact?: boolean }) {
  const { data } = useWrapperSetting();
  const save = useSaveWrapperSetting();
  const s = data ?? DEFAULT_WRAPPER_SETTING;
  const change = (next: typeof s) =>
    save.mutate(next, { onError: (e) => toast.error((e as Error).message) });

  return (
    <div className="flex items-center gap-2">
      {compact ? null : <span className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Wrapper</span>}
      <select
        aria-label="Site wrapper"
        value={s.choice}
        onChange={(e) => change({ ...s, choice: e.target.value })}
        className={`${compact ? "w-24" : "min-w-0 flex-1"} rounded-md border-2 border-foreground bg-background px-2 py-1 text-xs font-semibold`}
      >
        <option value="auto">🗓️ Auto (by date)</option>
        {WRAPPERS.map((w) => (
          <option key={w.id} value={w.id}>
            {w.emoji} {w.label}
          </option>
        ))}
      </select>
      {compact ? null : (
        <label className="flex items-center gap-1 text-xs font-semibold" title="Falling pieces and the corner drawing">
          <input type="checkbox" checked={s.effects} onChange={(e) => change({ ...s, effects: e.target.checked })} />
          Effects
        </label>
      )}
    </div>
  );
}
