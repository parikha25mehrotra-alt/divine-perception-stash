import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Site wrappers: seasonal or festive looks for the whole app.
 * Colours for each one live in src/styles.css under html[data-wrapper="<id>"].
 *
 * `when` tells "Auto (by date)" when to switch it on:
 *   "MM-DD"       repeats every year          e.g. { from: "12-01", to: "12-30" }
 *   "YYYY-MM-DD"  one year only (moving dates) e.g. { from: "2027-10-25", to: "2027-11-02" }
 * The first wrapper in this list whose dates match wins, so festivals sit above seasons.
 */
export type Wrapper = {
  id: string;
  label: string;
  emoji: string; // replaces the ✦ logo mark
  garland: string; // repeated along the top of every page ("" = none)
  falling: string[]; // drift down the screen ([] = none)
  when?: { from: string; to: string }[];
};

export const EVERYDAY: Wrapper = { id: "everyday", label: "Everyday", emoji: "✦", garland: "", falling: [] };

export const WRAPPERS: Wrapper[] = [
  EVERYDAY,
  // ── Festivals ──
  {
    id: "newyear",
    label: "New Year",
    emoji: "🎆",
    garland: "🎉 ✨ 🥂 ✨ ",
    falling: ["✨", "🎊", "⭐"],
    when: [{ from: "12-31", to: "01-06" }],
  },
   {
    id: "christmaseve",
    label: "Christmas Eve",
    emoji: "🌙",
    garland: "",
    falling: [],
    when: [{ from: "12-24", to: "12-25" }],
  },
  {
    id: "christmas",
    label: "Christmas",
    emoji: "🎄",
    garland: "🎄 ✨ 🎁 ❄️ ",
    falling: ["❄️", "❄", "✨"],
    when: [{ from: "12-01", to: "12-30" }],
  },
  {
    id: "valentine",
    label: "Valentine's",
    emoji: "💘",
    garland: "💖 💌 🌹 💕 ",
    falling: ["💖", "💕", "🌸"],
    when: [{ from: "02-07", to: "02-14" }],
  },
  {
    id: "holi",
    label: "Holi",
    emoji: "🎨",
    garland: "💜 💛 💚 🩷 💙 ",
    falling: ["🟣", "🟡", "🟢", "🩷", "🔵"],
    // Holi moves every year. Add its dates here, e.g. { from: "2027-03-18", to: "2027-03-23" }
  },
  {
    id: "navratri",
    label: "Navratri",
    emoji: "🪷",
    garland: "🪷 🔱 🌼 🥁 ",
    falling: ["🌼", "🪷", "✨"],
    // Add this year's dates, e.g. { from: "2027-10-01", to: "2027-10-10" }
  },
  {
    id: "diwali",
    label: "Diwali",
    emoji: "🪔",
    garland: "🪔 🌼 ✨ 🎇 ",
    falling: ["✨", "🌼", "🎇"],
    // Add this year's dates, e.g. { from: "2027-10-25", to: "2027-11-02" }
  },
  {
    id: "halloween",
    label: "Halloween",
    emoji: "🎃",
    garland: "🎃 🦇 👻 🕸️ ",
    falling: ["🦇", "👻", "🍬"],
    when: [{ from: "10-25", to: "10-31" }],
  },
  // ── Seasons ──
  {
    id: "spring",
    label: "Spring",
    emoji: "🌸",
    garland: "🌸 🌿 🌷 🦋 ",
    falling: ["🌸", "🌼", "🍃"],
    when: [{ from: "02-15", to: "03-31" }],
  },
  {
    id: "summer",
    label: "Summer",
    emoji: "☀️",
    garland: "☀️ 🍋 🌺 🍉 ",
    falling: ["🌺", "🍋"],
    when: [{ from: "04-01", to: "06-30" }],
  },
  {
    id: "monsoon",
    label: "Monsoon",
    emoji: "🌧️",
    garland: "☔ 🌧️ 🌈 🐸 ",
    falling: ["💧", "💧", "🌧️"],
    when: [{ from: "07-01", to: "09-30" }],
  },
  {
    id: "autumn",
    label: "Autumn",
    emoji: "🍂",
    garland: "🍂 🍁 🌰 🍄 ",
    falling: ["🍂", "🍁"],
    when: [{ from: "10-01", to: "11-30" }],
  },
  {
    id: "winter",
    label: "Winter",
    emoji: "❄️",
    garland: "❄️ ☕ 🧣 ⛄ ",
    falling: ["❄️", "❄"],
    when: [{ from: "12-01", to: "02-14" }],
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

function inWindow(d: Date, w: { from: string; to: string }) {
  const md = `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (w.from.length === 10) {
    const full = `${d.getFullYear()}-${md}`;
    return full >= w.from && full <= w.to;
  }
  // Repeating window; "12-31" → "01-06" wraps over New Year.
  return w.from <= w.to ? md >= w.from && md <= w.to : md >= w.from || md <= w.to;
}

export function autoWrapper(d = new Date()): Wrapper {
  return WRAPPERS.find((w) => w.when?.some((x) => inWindow(d, x))) ?? EVERYDAY;
}

/* ── The chosen wrapper is shared by everyone (stored in app_settings) ───── */

export type WrapperSetting = { choice: string; effects: boolean }; // choice: "auto" or a wrapper id
export const DEFAULT_WRAPPER_SETTING: WrapperSetting = { choice: "everyday", effects: true };

const db = supabase as unknown as { from: (t: string) => any };

export function useWrapperSetting() {
  return useQuery({
    queryKey: ["app_settings", "wrapper"],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<WrapperSetting> => {
      const { data, error } = await db.from("app_settings").select("value").eq("key", "wrapper").maybeSingle();
      if (error) throw error;
      return { ...DEFAULT_WRAPPER_SETTING, ...((data?.value as Partial<WrapperSetting> | null) ?? {}) };
    },
  });
}

export function useSaveWrapperSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (value: WrapperSetting) => {
      const { error } = await db.from("app_settings").upsert({ key: "wrapper", value });
      if (error) throw error;
    },
    onMutate: (value) => qc.setQueryData(["app_settings", "wrapper"], value),
    onSettled: () => qc.invalidateQueries({ queryKey: ["app_settings", "wrapper"] }),
  });
}

export function resolveWrapper(s: WrapperSetting): Wrapper {
  if (s.choice === "auto") return autoWrapper();
  return WRAPPERS.find((w) => w.id === s.choice) ?? EVERYDAY;
}
