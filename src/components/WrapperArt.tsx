import type { ReactNode } from "react";

/**
 * Paper-cut artwork for the site wrappers: a scene for the top of the Dashboard,
 * a garland for every page, a small mark for the logo, a corner peeker and the
 * shapes that drift down the screen. Colours come from each wrapper's palette in
 * src/styles.css (html[data-wrapper="…"]), so changing a palette re-colours its art.
 * To add a wrapper: add it to src/lib/wrappers.ts, add its palette, then add an
 * entry to ART at the bottom of this file.
 */

const C = {
  p: "var(--primary)",
  s: "var(--secondary)",
  a: "var(--accent)",
  bg: "var(--background)",
  fg: "var(--foreground)",
  m: "var(--muted)",
};
const mix = (a: string, b: string, pctA = 50) => `color-mix(in oklch, ${a} ${pctA}%, ${b})`;
const W = 1280;
const H = 220;

function starPath(cx: number, cy: number, r: number, n = 5, inner = 0.45) {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const rr = i % 2 ? r * inner : r;
    const t = (Math.PI / n) * i - Math.PI / 2;
    d += `${i ? "L" : "M"}${(cx + rr * Math.cos(t)).toFixed(1)} ${(cy + rr * Math.sin(t)).toFixed(1)}`;
  }
  return `${d}Z`;
}

/* ── Paper pieces ──────────────────────────────────────────────────────── */

/** One paper layer: everything inside it casts a soft shadow on what is behind. */
const L = ({ children }: { children: ReactNode }) => <g filter="url(#wr-paper)">{children}</g>;

const Hill = ({ y, amp = 18, fill, flip = false }: { y: number; amp?: number; fill: string; flip?: boolean }) => {
  const a = flip ? -amp : amp;
  return <path d={`M0 ${H} V${y} C320 ${y - a} 480 ${y + a} 640 ${y} S1000 ${y - a} ${W} ${y + a * 0.4} V${H}Z`} fill={fill} />;
};

const Star = ({ cx, cy, r, c = C.a }: { cx: number; cy: number; r: number; c?: string }) => (
  <path d={starPath(cx, cy, r)} fill={c} />
);

const Tree = ({ x, base, h, w, star = true, snow = false }: { x: number; base: number; h: number; w: number; star?: boolean; snow?: boolean }) => {
  const top = base - h;
  const tiers = [
    { apex: top + h * 0.28, y: base, half: w / 2, c: C.fg },
    { apex: top + h * 0.18, y: base - h * 0.24, half: w * 0.4, c: mix(C.fg, C.s, 45) },
    { apex: top + h * 0.1, y: base - h * 0.46, half: w * 0.3, c: C.s },
  ];
  return (
    <g>
      <rect x={x - w * 0.05} y={base - 4} width={w * 0.1} height={14} fill={mix(C.fg, C.p, 60)} />
      {tiers.map((t, i) => (
        <path key={i} d={`M${x} ${t.apex} L${x - t.half} ${t.y} H${x + t.half}Z`} fill={snow && i === 2 ? C.bg : t.c} />
      ))}
      {star ? <Star cx={x} cy={top + h * 0.1} r={h * 0.1} /> : null}
    </g>
  );
};

const Pine = ({ x, base, h, c = C.fg, cap }: { x: number; base: number; h: number; c?: string; cap?: string }) => (
  <g>
    <path d={`M${x} ${base - h} L${x - h * 0.32} ${base} H${x + h * 0.32}Z`} fill={c} />
    {cap ? <path d={`M${x} ${base - h} L${x - h * 0.12} ${base - h * 0.62} L${x} ${base - h * 0.7} L${x + h * 0.12} ${base - h * 0.62}Z`} fill={cap} /> : null}
  </g>
);

const Present = ({ x, y, w, h, box, rib }: { x: number; y: number; w: number; h: number; box: string; rib: string }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={box} />
    <rect x={x + w / 2 - 4} y={y} width={8} height={h} fill={rib} />
    <ellipse cx={x + w / 2 - 8} cy={y - 4} rx={8} ry={5} fill={rib} />
    <ellipse cx={x + w / 2 + 8} cy={y - 4} rx={8} ry={5} fill={rib} />
  </g>
);

const Stocking = ({ x, y, c = C.bg, cuff = C.s }: { x: number; y: number; c?: string; cuff?: string }) => (
  <g>
    <line x1={x + 13} y1={0} x2={x + 13} y2={y} stroke={C.a} strokeWidth={2} />
    <path d={`M${x} ${y + 4} h26 v40 l14 12 -10 12 -26 -16z`} fill={c} />
    <rect x={x - 2} y={y} width={30} height={10} fill={cuff} />
  </g>
);

const CandyCane = ({ x, y, h = 65 }: { x: number; y: number; h?: number }) => (
  <g fill="none" strokeWidth={8} strokeLinecap="round">
    <path d={`M${x} ${y} V${y - h} a14 14 0 0 1 28 0`} stroke={C.bg} />
    <path d={`M${x} ${y} V${y - h} a14 14 0 0 1 28 0`} stroke={C.p} strokeDasharray="8 9" />
  </g>
);

const Snowflake = ({ cx, cy, r, c = C.bg, w = 3 }: { cx: number; cy: number; r: number; c?: string; w?: number }) => (
  <g stroke={c} strokeWidth={w} strokeLinecap="round">
    {[0, 60, 120].map((a) => (
      <g key={a} transform={`rotate(${a} ${cx} ${cy})`}>
        <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} />
        <path d={`M${cx - r * 0.3} ${cy - r * 0.75} L${cx} ${cy - r * 0.5} L${cx + r * 0.3} ${cy - r * 0.75}`} fill="none" />
        <path d={`M${cx - r * 0.3} ${cy + r * 0.75} L${cx} ${cy + r * 0.5} L${cx + r * 0.3} ${cy + r * 0.75}`} fill="none" />
      </g>
    ))}
  </g>
);

const Moon = ({ cx, cy, r, c = C.a, sky }: { cx: number; cy: number; r: number; c?: string; sky?: string }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill={c} />
    {sky ? <circle cx={cx + r * 0.45} cy={cy - r * 0.25} r={r * 0.85} fill={sky} /> : null}
  </g>
);

const Diya = ({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <path d="M-6 -6 C-10 -18 0 -28 0 -34 C0 -28 10 -18 6 -6 Z" fill={C.a} />
    <path d="M-2.5 -8 C-4 -14 0 -19 0 -22 C0 -19 4 -14 2.5 -8 Z" fill={C.bg} />
    <path d="M-26 -6 H26 C22 10 10 16 0 16 C-10 16 -22 10 -26 -6 Z" fill={mix(C.p, C.fg, 70)} />
    <path d="M-20 0 H20" stroke={C.a} strokeWidth={3} strokeDasharray="3 4" />
  </g>
);

const Lantern = ({ cx, cy, c = C.p, s = 1 }: { cx: number; cy: number; c?: string; s?: number }) => (
  <g>
    <line x1={cx} y1={0} x2={cx} y2={cy - 22 * s} stroke={C.a} strokeWidth={2} />
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <path d="M0 -24 L20 -4 L0 18 L-20 -4Z" fill={c} />
      <path d="M-20 -4 H20" stroke={C.a} strokeWidth={4} />
      <path d="M0 -24 V18" stroke={C.a} strokeWidth={2} />
      <path d="M-10 18 V40 M0 18 V44 M10 18 V40" stroke={C.a} strokeWidth={3} strokeLinecap="round" />
    </g>
  </g>
);

const Rangoli = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <g>
    {Array.from({ length: 8 }, (_, i) => (
      <ellipse key={`a${i}`} cx={cx} cy={cy - r * 0.62} rx={r * 0.22} ry={r * 0.4} fill={i % 2 ? C.p : C.s} transform={`rotate(${i * 45} ${cx} ${cy})`} />
    ))}
    {Array.from({ length: 8 }, (_, i) => (
      <ellipse key={`b${i}`} cx={cx} cy={cy - r * 0.35} rx={r * 0.13} ry={r * 0.24} fill={C.a} transform={`rotate(${i * 45 + 22.5} ${cx} ${cy})`} />
    ))}
    <circle cx={cx} cy={cy} r={r * 0.2} fill={C.bg} />
    <circle cx={cx} cy={cy} r={r * 0.1} fill={C.p} />
  </g>
);

const Pumpkin = ({ cx, cy, r, face = false }: { cx: number; cy: number; r: number; face?: boolean }) => (
  <g>
    <rect x={cx - 3} y={cy - r - 10} width={7} height={14} rx={2} fill={C.fg} />
    <ellipse cx={cx - r * 0.45} cy={cy} rx={r * 0.6} ry={r * 0.9} fill={mix(C.p, C.fg, 80)} />
    <ellipse cx={cx + r * 0.45} cy={cy} rx={r * 0.6} ry={r * 0.9} fill={mix(C.p, C.fg, 80)} />
    <ellipse cx={cx} cy={cy} rx={r * 0.62} ry={r * 0.95} fill={C.p} />
    {face ? (
      <g fill={C.a}>
        <path d={`M${cx - r * 0.45} ${cy - r * 0.15} l${r * 0.15} ${-r * 0.3} l${r * 0.15} ${r * 0.3}z`} />
        <path d={`M${cx + r * 0.15} ${cy - r * 0.15} l${r * 0.15} ${-r * 0.3} l${r * 0.15} ${r * 0.3}z`} />
        <path d={`M${cx - r * 0.5} ${cy + r * 0.2} q${r * 0.5} ${r * 0.5} ${r} 0 l${-r * 0.2} ${r * 0.15} l${-r * 0.15} ${-r * 0.12} l${-r * 0.15} ${r * 0.12} l${-r * 0.2} ${-r * 0.12}z`} />
      </g>
    ) : null}
  </g>
);

const Bat = ({ cx, cy, s = 1, c = C.fg }: { cx: number; cy: number; s?: number; c?: string }) => (
  <path
    transform={`translate(${cx} ${cy}) scale(${s})`}
    d="M0 -4 C3 -8 5 -8 6 -4 C12 -10 20 -8 26 -2 C20 -2 18 2 16 6 C13 2 9 2 6 6 L0 10 L-6 6 C-9 2 -13 2 -16 6 C-18 2 -20 -2 -26 -2 C-20 -8 -12 -10 -6 -4 C-5 -8 -3 -8 0 -4Z"
    fill={c}
  />
);

const Ghost = ({ cx, cy, s = 1, outline = false }: { cx: number; cy: number; s?: number; outline?: boolean }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <path d="M-20 20 V-4 A20 20 0 0 1 20 -4 V20 L13 14 L7 20 L0 14 L-7 20 L-13 14Z" fill={C.bg} stroke={outline ? C.fg : "none"} strokeWidth={2.5} strokeLinejoin="round" />
    <circle cx={-7} cy={-4} r={3} fill={C.fg} />
    <circle cx={7} cy={-4} r={3} fill={C.fg} />
  </g>
);

const heartD = "M0 9 C-16 -2 -12 -15 0 -8 C12 -15 16 -2 0 9Z";
const Heart = ({ cx, cy, s = 1, c = C.p, rot = 0 }: { cx: number; cy: number; s?: number; c?: string; rot?: number }) => (
  <path d={heartD} transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${s})`} fill={c} />
);

const Flower = ({ cx, cy, r, petal = C.p, center = C.a, n = 5 }: { cx: number; cy: number; r: number; petal?: string; center?: string; n?: number }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const t = ((Math.PI * 2) / n) * i;
      return <circle key={i} cx={cx + Math.cos(t) * r * 0.6} cy={cy + Math.sin(t) * r * 0.6} r={r * 0.48} fill={petal} />;
    })}
    <circle cx={cx} cy={cy} r={r * 0.38} fill={center} />
  </g>
);

const Stem = ({ x, y, h, c = C.s }: { x: number; y: number; h: number; c?: string }) => (
  <g>
    <path d={`M${x} ${y} V${y - h}`} stroke={c} strokeWidth={5} />
    <ellipse cx={x + 9} cy={y - h * 0.45} rx={9} ry={4} fill={c} transform={`rotate(-30 ${x + 9} ${y - h * 0.45})`} />
  </g>
);

const Sun = ({ cx, cy, r, c = C.a }: { cx: number; cy: number; r: number; c?: string }) => (
  <g>
    <path d={starPath(cx, cy, r * 1.45, 12, 0.72)} fill={mix(c, C.p, 70)} />
    <circle cx={cx} cy={cy} r={r} fill={c} />
  </g>
);

const Cloud = ({ cx, cy, s = 1, c = C.bg }: { cx: number; cy: number; s?: number; c?: string }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`} fill={c}>
    <circle cx={-22} cy={4} r={16} />
    <circle cx={0} cy={-6} r={22} />
    <circle cx={24} cy={4} r={15} />
    <rect x={-38} y={4} width={77} height={16} rx={8} />
  </g>
);

const leafD = "M0 -14 Q11 -3 0 14 Q-11 -3 0 -14Z";
const Leaf = ({ cx, cy, s = 1, rot = 0, c = C.p }: { cx: number; cy: number; s?: number; rot?: number; c?: string }) => (
  <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${s})`}>
    <path d={leafD} fill={c} />
    <path d="M0 -10 V12" stroke={mix(c, C.fg, 60)} strokeWidth={1.5} />
  </g>
);

const Maple = ({ cx, cy, s = 1, rot = 0, c = C.p }: { cx: number; cy: number; s?: number; rot?: number; c?: string }) => (
  <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${s})`}>
    <path d={starPath(0, 0, 16, 5, 0.5)} fill={c} />
    <path d="M0 4 V20" stroke={c} strokeWidth={2.5} />
  </g>
);

const Firework = ({ cx, cy, r, c = C.a }: { cx: number; cy: number; r: number; c?: string }) => (
  <g stroke={c} strokeWidth={3} strokeLinecap="round">
    {Array.from({ length: 12 }, (_, i) => {
      const t = (Math.PI / 6) * i;
      return (
        <g key={i}>
          <line x1={cx + Math.cos(t) * r * 0.35} y1={cy + Math.sin(t) * r * 0.35} x2={cx + Math.cos(t) * r * 0.85} y2={cy + Math.sin(t) * r * 0.85} />
          <circle cx={cx + Math.cos(t) * r} cy={cy + Math.sin(t) * r} r={2.5} fill={c} stroke="none" />
        </g>
      );
    })}
  </g>
);

const Snowman = ({ cx, base, s = 1 }: { cx: number; base: number; s?: number }) => (
  <g transform={`translate(${cx} ${base}) scale(${s})`}>
    <circle cx={0} cy={-26} r={28} fill={mix(C.bg, C.s, 80)} />
    <circle cx={0} cy={-72} r={20} fill={mix(C.bg, C.s, 80)} />
    <rect x={-16} y={-104} width={32} height={8} fill={C.fg} />
    <rect x={-10} y={-122} width={20} height={20} fill={C.fg} />
    <path d="M-18 -56 H18 V-48 H6 V-30 H-2 V-48 H-18Z" fill={C.p} />
    <path d="M0 -72 L16 -69 L0 -66Z" fill={mix(C.p, C.a, 40)} />
    <circle cx={-7} cy={-78} r={2.5} fill={C.fg} />
    <circle cx={7} cy={-78} r={2.5} fill={C.fg} />
    <circle cx={0} cy={-30} r={3} fill={C.fg} />
    <circle cx={0} cy={-18} r={3} fill={C.fg} />
  </g>
);

const Mountain = ({ x, base, w, h, c, cap }: { x: number; base: number; w: number; h: number; c: string; cap?: string }) => (
  <g>
    <path d={`M${x - w / 2} ${base} L${x} ${base - h} L${x + w / 2} ${base}Z`} fill={c} />
    {cap ? (
      <path d={`M${x} ${base - h} L${x - w * 0.15} ${base - h * 0.7} L${x - w * 0.05} ${base - h * 0.75} L${x + w * 0.04} ${base - h * 0.66} L${x + w * 0.15} ${base - h * 0.7}Z`} fill={cap} />
    ) : null}
  </g>
);

const Butterfly = ({ cx, cy, s = 1, c = C.p }: { cx: number; cy: number; s?: number; c?: string }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <ellipse cx={-9} cy={-6} rx={10} ry={8} fill={c} transform="rotate(-25 -9 -6)" />
    <ellipse cx={9} cy={-6} rx={10} ry={8} fill={c} transform="rotate(25 9 -6)" />
    <ellipse cx={-7} cy={7} rx={7} ry={5} fill={C.a} />
    <ellipse cx={7} cy={7} rx={7} ry={5} fill={C.a} />
    <rect x={-1.5} y={-10} width={3} height={22} rx={1.5} fill={C.fg} />
  </g>
);

const PaperBoat = ({ cx, cy, s = 1, c = C.bg }: { cx: number; cy: number; s?: number; c?: string }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <path d="M-34 0 H34 L22 16 H-22Z" fill={c} />
    <path d="M-12 0 L0 -26 L12 0Z" fill={mix(c, C.s, 75)} />
    <path d="M-34 0 L-20 -10 L-12 0 M34 0 L20 -10 L12 0" fill={mix(c, C.s, 85)} />
  </g>
);

const Umbrella = ({ cx, cy, r, c = C.p }: { cx: number; cy: number; r: number; c?: string }) => (
  <g>
    <path d={`M${cx} ${cy} V${cy + r * 1.2} a${r * 0.18} ${r * 0.18} 0 0 1 ${-r * 0.36} 0`} stroke={C.fg} strokeWidth={4} fill="none" />
    <path d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy} Q${cx + r * 0.75} ${cy - 8} ${cx + r * 0.5} ${cy} Q${cx + r * 0.25} ${cy - 8} ${cx} ${cy} Q${cx - r * 0.25} ${cy - 8} ${cx - r * 0.5} ${cy} Q${cx - r * 0.75} ${cy - 8} ${cx - r} ${cy}Z`} fill={c} />
    <path d={`M${cx} ${cy - r} Q${cx - r * 0.3} ${cy - r * 0.5} ${cx - r * 0.5} ${cy - 3} M${cx} ${cy - r} Q${cx + r * 0.3} ${cy - r * 0.5} ${cx + r * 0.5} ${cy - 3}`} stroke={mix(c, C.fg, 70)} strokeWidth={2} fill="none" />
  </g>
);

const Watermelon = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <g>
    <path d={`M${cx - r} ${cy} A${r} ${r} 0 0 0 ${cx + r} ${cy}Z`} fill={C.s} />
    <path d={`M${cx - r * 0.85} ${cy} A${r * 0.85} ${r * 0.85} 0 0 0 ${cx + r * 0.85} ${cy}Z`} fill={C.bg} />
    <path d={`M${cx - r * 0.75} ${cy} A${r * 0.75} ${r * 0.75} 0 0 0 ${cx + r * 0.75} ${cy}Z`} fill={C.p} />
    {[-0.4, 0, 0.4].map((k) => (
      <ellipse key={k} cx={cx + k * r} cy={cy + r * 0.3} rx={2} ry={3.5} fill={C.fg} />
    ))}
  </g>
);

const Mango = ({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <path d="M0 -22 C18 -22 26 -2 18 12 C10 24 -14 22 -20 8 C-26 -6 -16 -22 0 -22Z" fill={C.a} />
    <path d="M-4 -14 C6 -16 14 -8 14 0" stroke={mix(C.p, C.a, 50)} strokeWidth={5} fill="none" strokeLinecap="round" />
    <Leaf cx={8} cy={-26} s={0.8} rot={60} c={C.s} />
  </g>
);

const Splash = ({ cx, cy, r, c }: { cx: number; cy: number; r: number; c: string }) => (
  <g fill={c}>
    <path d={starPath(cx, cy, r, 9, 0.72)} stroke={c} strokeWidth={r * 0.35} strokeLinejoin="round" />
    <circle cx={cx + r * 1.4} cy={cy - r * 0.6} r={r * 0.14} />
    <circle cx={cx - r * 1.3} cy={cy + r * 0.7} r={r * 0.1} />
    <circle cx={cx + r * 0.9} cy={cy + r * 1.3} r={r * 0.12} />
  </g>
);

const Thali = ({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <ellipse cx={0} cy={6} rx={60} ry={13} fill={C.a} />
    <ellipse cx={0} cy={4} rx={52} ry={9} fill={mix(C.a, C.fg, 80)} />
    <path d="M-44 4 Q-34 -18 -22 4Z" fill={C.p} />
    <path d="M-16 4 Q0 -24 16 4Z" fill={C.s} />
    <path d="M22 4 Q34 -18 44 4Z" fill={mix(C.s, C.a, 30)} />
  </g>
);

const Dandiya = ({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    {[-30, 30].map((r, i) => (
      <g key={r} transform={`rotate(${r})`}>
        <rect x={-4} y={-40} width={8} height={80} rx={4} fill={i ? C.p : C.s} />
        {[-28, -12, 4, 20].map((y) => (
          <rect key={y} x={-4} y={y} width={8} height={5} fill={C.a} />
        ))}
      </g>
    ))}
  </g>
);

const Envelope = ({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <rect x={-34} y={-22} width={68} height={44} fill={C.bg} />
    <path d="M-34 -22 L0 6 L34 -22" fill={mix(C.bg, C.p, 80)} />
    <Heart cx={0} cy={6} s={0.7} c={C.p} />
  </g>
);

const Mushroom = ({ cx, base, s = 1 }: { cx: number; base: number; s?: number }) => (
  <g transform={`translate(${cx} ${base}) scale(${s})`}>
    <rect x={-7} y={-22} width={14} height={22} rx={4} fill={C.bg} />
    <path d="M-24 -20 A24 22 0 0 1 24 -20Z" fill={C.s} />
    <circle cx={-10} cy={-30} r={3.5} fill={C.bg} />
    <circle cx={6} cy={-35} r={3} fill={C.bg} />
    <circle cx={14} cy={-25} r={2.5} fill={C.bg} />
  </g>
);

const RoundTree = ({ x, base, h, c }: { x: number; base: number; h: number; c: string }) => (
  <g>
    <rect x={x - 4} y={base - h * 0.45} width={8} height={h * 0.45} fill={C.fg} />
    <circle cx={x} cy={base - h * 0.68} r={h * 0.32} fill={c} />
  </g>
);

const Skyline = ({ base, c, win }: { base: number; c: string; win: string }) => {
  const blocks = [
    [0, 60], [70, 95], [150, 70], [215, 120], [300, 80], [370, 105], [460, 65], [800, 90], [870, 125], [960, 75], [1030, 110], [1120, 70], [1185, 100],
  ];
  return (
    <g>
      {blocks.map(([x, h], i) => (
        <g key={i}>
          <rect x={x} y={base - h} width={70} height={h} fill={c} />
          {Array.from({ length: Math.floor(h / 26) }, (_, r) => (
            <g key={r}>
              <rect x={x + 14} y={base - h + 12 + r * 26} width={10} height={12} fill={(i + r) % 3 ? win : c} />
              <rect x={x + 42} y={base - h + 12 + r * 26} width={10} height={12} fill={(i + r) % 2 ? win : c} />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
};

const House = ({ x, base, c, win }: { x: number; base: number; c: string; win: string }) => (
  <g>
    <path d={`M${x} ${base} V${base - 70} L${x + 50} ${base - 120} L${x + 100} ${base - 70} V${base}Z`} fill={c} />
    <path d={`M${x + 60} ${base - 70} V${base - 145} L${x + 82} ${base - 172} L${x + 104} ${base - 145} V${base - 70}Z`} fill={c} />
    <rect x={x + 20} y={base - 55} width={18} height={22} fill={win} />
    <rect x={x + 62} y={base - 55} width={18} height={22} fill={win} />
    <rect x={x + 74} y={base - 130} width={14} height={18} fill={win} />
    <path d={`M${x + 40} ${base} V${base - 26} a10 10 0 0 1 20 0 V${base}Z`} fill={win} />
  </g>
);

/* ── Scenes (1280 × 220, cropped from the sides on small screens) ──────── */

function Scene({ sky, children }: { sky: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="block h-full w-full" aria-hidden>
      <defs>
        <filter id="wr-paper" x="-5%" y="-5%" width="110%" height="120%">
          <feDropShadow dx="3" dy="4" stdDeviation="2" floodOpacity="0.35" />
        </filter>
      </defs>
      <rect width={W} height={H} fill={sky} />
      {children}
    </svg>
  );
}

const christmas = (
  <Scene sky={C.p}>
    <path d="M0 30 Q160 70 320 40 T640 45 T960 40 T1280 35" stroke={C.a} strokeWidth={3} fill="none" />
    <L>
      {[[90, 60, 14], [180, 120, 9], [1110, 70, 13], [1210, 130, 9], [380, 90, 8], [890, 100, 8]].map(([x, y, r]) => (
        <Snowflake key={x} cx={x} cy={y} r={r} />
      ))}
      <Stocking x={240} y={38} />
      <Stocking x={980} y={36} c={C.a} cuff={C.bg} />
    </L>
    <L>
      <Hill y={196} amp={14} fill={mix(C.bg, C.s, 80)} flip />
      <Pine x={70} base={205} h={80} c={mix(C.fg, C.s, 60)} cap={C.bg} />
      <Pine x={150} base={210} h={58} c={C.fg} cap={C.bg} />
      <Pine x={1150} base={208} h={70} c={mix(C.fg, C.s, 60)} cap={C.bg} />
      <Pine x={1230} base={210} h={92} c={C.fg} cap={C.bg} />
    </L>
    <L>
      <Hill y={200} amp={10} fill={C.bg} />
      <Tree x={640} base={200} h={186} w={200} />
      {[[615, 110, 8, C.p], [668, 140, 8, C.a], [600, 175, 9, C.bg], [690, 180, 9, C.p], [648, 90, 6, C.bg], [628, 150, 6, C.a]].map(([x, y, r, c]) => (
        <circle key={`${x}`} cx={x as number} cy={y as number} r={r as number} fill={c as string} />
      ))}
      <Present x={760} y={160} w={60} h={45} box={C.s} rib={C.a} />
      <Present x={830} y={175} w={44} h={30} box={C.bg} rib={C.p} />
      <Present x={470} y={170} w={54} h={36} box={C.a} rib={C.p} />
      <Present x={538} y={182} w={36} h={24} box={C.s} rib={C.bg} />
      <CandyCane x={410} y={205} />
      <CandyCane x={910} y={205} />
    </L>
  </Scene>
);


const NIGHT = "oklch(0.25 0.07 265)";
const Reindeer = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <g transform={`translate(${x} ${y})`} fill={c} stroke={c} strokeLinecap="round">
    <ellipse cx={0} cy={0} rx={16} ry={7} stroke="none" />
    <path d="M-12 4 L-18 16 M-6 5 L-4 17 M8 5 L14 15 M12 3 L20 12" strokeWidth={3} fill="none" />
    <path d="M14 -3 L22 -12" strokeWidth={5} fill="none" />
    <ellipse cx={26} cy={-13} rx={6} ry={4} stroke="none" />
    <path d="M22 -16 L18 -26 M19 -22 L13 -24 M25 -17 L26 -28 M26 -23 L31 -26" strokeWidth={2} fill="none" />
  </g>
);
const Sleigh = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <g transform={`translate(${x} ${y}) rotate(-8)`} fill={c} stroke={c}>
    <path d="M-30 -6 H20 C28 -6 30 -20 24 -24 L30 -26 C40 -14 34 6 18 6 H-30Z" stroke="none" />
    <path d="M-34 12 H26 C34 12 36 6 34 2" strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d="M-24 6 V12 M10 6 V12" strokeWidth={3} />
    <circle cx={-8} cy={-16} r={9} stroke="none" />
    <path d="M-16 -22 L-6 -36 L0 -22Z" stroke="none" />
    <rect x={-30} y={-22} width={14} height={16} stroke="none" />
    <path d="M30 -10 L60 -16 M60 -16 L110 -26 M110 -26 L160 -36" strokeWidth={1.5} fill="none" />
    <Reindeer x={70} y={-20} c={c} />
    <Reindeer x={120} y={-30} c={c} />
    <Reindeer x={170} y={-40} c={c} />
  </g>
);
const Cottage = ({ x, base, w, h, roof, win }: { x: number; base: number; w: number; h: number; roof: string; win: string }) => (
  <g>
    <rect x={x} y={base - h} width={w} height={h} fill={mix(NIGHT, C.fg, 45)} />
    <path d={`M${x - 8} ${base - h} L${x + w / 2} ${base - h - w * 0.45} L${x + w + 8} ${base - h}Z`} fill={roof} />
    <path d={`M${x - 8} ${base - h} L${x + w / 2} ${base - h - w * 0.45} L${x + w + 8} ${base - h} L${x + w + 4} ${base - h + 6} L${x + w / 2} ${base - h - w * 0.45 + 8} L${x - 4} ${base - h + 6}Z`} fill={C.bg} />
    <rect x={x + w * 0.18} y={base - h * 0.7} width={w * 0.22} height={h * 0.3} fill={win} />
    <rect x={x + w * 0.6} y={base - h * 0.7} width={w * 0.22} height={h * 0.3} fill={win} />
  </g>
);
const Church = ({ x, base, win }: { x: number; base: number; win: string }) => (
  <g>
    <rect x={x} y={base - 70} width={80} height={70} fill={mix(NIGHT, C.fg, 55)} />
    <path d={`M${x - 6} ${base - 70} L${x + 40} ${base - 100} L${x + 86} ${base - 70}Z`} fill={C.bg} />
    <rect x={x + 26} y={base - 140} width={28} height={70} fill={mix(NIGHT, C.fg, 55)} />
    <path d={`M${x + 22} ${base - 140} L${x + 40} ${base - 172} L${x + 58} ${base - 140}Z`} fill={C.bg} />
    <path d={`M${x + 40} ${base - 186} V${base - 170} M${x + 34} ${base - 180} H${x + 46}`} stroke={C.a} strokeWidth={3} />
    <path d={`M${x + 33} ${base - 110} v-12 a7 7 0 0 1 14 0 v12Z`} fill={win} />
    <path d={`M${x + 30} ${base} v-26 a10 10 0 0 1 20 0 v26Z`} fill={win} />
    <circle cx={x + 14} cy={base - 44} r={7} fill={win} />
    <circle cx={x + 66} cy={base - 44} r={7} fill={win} />
  </g>
);

const christmasEve = (
  <Scene sky={NIGHT}>
    {[[50, 30], [160, 80], [300, 24], [460, 60], [560, 20], [1180, 30], [1250, 90], [720, 46], [1000, 110]].map(([x, y], i) => (
      <Star key={x} cx={x} cy={y} r={3 + (i % 3)} c={C.a} />
    ))}
    <circle cx={930} cy={84} r={80} fill={mix(C.a, C.bg, 45)} />
    <L>
      <Sleigh x={842} y={112} c={NIGHT} />
      {[[120, 120, 9], [380, 100, 7], [640, 60, 8], [1120, 140, 9]].map(([x, y, r]) => (
        <Snowflake key={x} cx={x} cy={y} r={r} w={2.5} />
      ))}
    </L>
    <L>
      <Hill y={176} amp={14} fill={mix(NIGHT, C.bg, 70)} flip />
      <Cottage x={90} base={186} w={70} h={46} roof={C.p} win={C.a} />
      <Cottage x={200} base={190} w={56} h={38} roof={C.s} win={C.a} />
      <Church x={560} base={186} win={C.a} />
      <Cottage x={1040} base={190} w={64} h={42} roof={C.s} win={C.a} />
      <Cottage x={1140} base={186} w={76} h={50} roof={C.p} win={C.a} />
      <Pine x={330} base={190} h={70} c={C.fg} cap={C.bg} />
      <Pine x={970} base={192} h={62} c={C.fg} cap={C.bg} />
    </L>
    <L>
      <Hill y={202} amp={8} fill={C.bg} />
      <Present x={430} y={184} w={46} h={30} box={C.p} rib={C.a} />
      <Present x={484} y={194} w={30} h={20} box={C.s} rib={C.bg} />
      <Present x={760} y={186} w={40} h={28} box={C.a} rib={C.p} />
      <Present x={808} y={196} w={28} h={18} box={C.p} rib={C.bg} />
    </L>
  </Scene>
);

const nextYear = () => {
  const d = new Date();
  return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
};

const NewYear = () => (
  <Scene sky={C.fg}>
    {[[60, 40], [140, 90], [520, 30], [760, 26], [1000, 50], [1240, 36], [330, 60], [1100, 110]].map(([x, y]) => (
      <Star key={x} cx={x} cy={y} r={5} c={C.a} />
    ))}
    <L>
      <Firework cx={240} cy={70} r={46} c={C.a} />
      <Firework cx={1040} cy={76} r={52} c={C.s} />
      <Firework cx={420} cy={46} r={28} c={C.p} />
      <Firework cx={880} cy={40} r={30} c={mix(C.p, C.bg, 60)} />
    </L>
    <L>
      <Skyline base={H} c={C.p} win={C.a} />
    </L>
    <L>
      <text x={640} y={170} textAnchor="middle" fontSize={120} fill={C.a} style={{ fontFamily: "var(--font-display)" }}>
        {nextYear()}
      </text>
    </L>
    <L>
      <Hill y={205} amp={6} fill={mix(C.fg, C.p, 60)} />
    </L>
  </Scene>
);

const valentine = (
  <Scene sky={C.p}>
    <L>
      {[[90, 60, 1.6, -15], [230, 120, 1, 10], [1060, 70, 1.4, 12], [1190, 130, 1.1, -10], [400, 50, 0.9, 0], [880, 46, 1, -8]].map(([x, y, s, r]) => (
        <Heart key={x} cx={x} cy={y} s={s} rot={r} c={mix(C.bg, C.s, 50)} />
      ))}
    </L>
    <L>
      <Hill y={190} amp={14} fill={C.s} flip />
    </L>
    <L>
      <Hill y={200} amp={10} fill={C.bg} />
      <Heart cx={640} cy={110} s={6.2} c={C.fg} />
      <Heart cx={640} cy={106} s={5} c={mix(C.p, C.fg, 75)} />
      <Heart cx={640} cy={102} s={3.6} c={C.s} />
      <Heart cx={640} cy={98} s={2} c={C.bg} />
      <Envelope cx={470} cy={178} s={1} />
      <Envelope cx={830} cy={182} s={0.8} />
      {[[540, 205, 70], [760, 205, 58], [380, 205, 50], [920, 205, 64]].map(([x, y, h], i) => (
        <g key={x}>
          <Stem x={x} y={y} h={h} c={C.fg} />
          <Flower cx={x} cy={y - h} r={16} petal={i % 2 ? C.p : mix(C.p, C.fg, 70)} center={C.a} n={6} />
        </g>
      ))}
    </L>
  </Scene>
);

const holi = (
  <Scene sky={C.bg}>
    <L>
      <Splash cx={120} cy={70} r={46} c={C.p} />
      <Splash cx={330} cy={50} r={30} c={C.a} />
      <Splash cx={980} cy={56} r={38} c={C.s} />
      <Splash cx={1170} cy={80} r={44} c={mix(C.s, C.a, 40)} />
      <Splash cx={520} cy={90} r={22} c={mix(C.p, C.a, 50)} />
      <Splash cx={790} cy={80} r={26} c={mix(C.p, C.s, 50)} />
    </L>
    <L>
      <Hill y={180} amp={16} fill={C.a} flip />
    </L>
    <L>
      <Hill y={196} amp={10} fill={C.p} />
      <Thali cx={640} cy={180} s={1.5} />
      {[[400, 170, C.s], [450, 186, C.a], [860, 172, C.p], [905, 186, C.s]].map(([x, y, c]) => (
        <g key={x as number}>
          <circle cx={x as number} cy={y as number} r={16} fill={c as string} />
          <path d={`M${x} ${(y as number) - 16} q-6 -10 4 -14`} stroke={C.fg} strokeWidth={2} fill="none" />
        </g>
      ))}
    </L>
  </Scene>
);

const navratri = (
  <Scene sky={C.p}>
    <path d="M0 18 H1280" stroke={C.a} strokeWidth={4} />
    <L>
      {Array.from({ length: 22 }, (_, i) => (
        <g key={i}>
          <path d={`M${30 + i * 58} 18 l-12 0 l12 28 l12 -28z`} fill={i % 2 ? C.s : mix(C.s, C.fg, 60)} />
          <circle cx={30 + i * 58} cy={24} r={8} fill={i % 2 ? C.a : mix(C.p, C.a, 40)} />
        </g>
      ))}
    </L>
    <L>
      <Hill y={186} amp={14} fill={mix(C.p, C.fg, 70)} flip />
      <Dandiya cx={170} cy={120} s={1.5} />
      <Dandiya cx={1110} cy={120} s={1.5} />
    </L>
    <L>
      <Hill y={200} amp={8} fill={C.bg} />
      <Rangoli cx={640} cy={118} r={74} />
      {[380, 470, 810, 900].map((x) => (
        <Diya key={x} cx={x} cy={194} s={1} />
      ))}
      <Flower cx={540} cy={188} r={14} petal={C.a} center={C.p} n={8} />
      <Flower cx={740} cy={188} r={14} petal={C.a} center={C.p} n={8} />
    </L>
  </Scene>
);

const diwali = (
  <Scene sky={C.fg}>
    {[[60, 120], [300, 40], [1000, 30], [1230, 110], [700, 20], [860, 60]].map(([x, y]) => (
      <Star key={x} cx={x} cy={y} r={4} c={C.a} />
    ))}
    <L>
      <Firework cx={140} cy={60} r={40} c={C.a} />
      <Firework cx={1140} cy={56} r={44} c={mix(C.s, C.bg, 60)} />
    </L>
    <L>
      <Lantern cx={300} cy={92} c={C.p} />
      <Lantern cx={460} cy={60} c={C.s} s={0.8} />
      <Lantern cx={820} cy={62} c={C.s} s={0.8} />
      <Lantern cx={980} cy={92} c={C.p} />
    </L>
    <L>
      <Hill y={180} amp={12} fill={C.s} flip />
    </L>
    <L>
      <Hill y={196} amp={8} fill={C.p} />
      <Rangoli cx={640} cy={140} r={62} />
      {[180, 280, 380, 900, 1000, 1100].map((x, i) => (
        <Diya key={x} cx={x} cy={200 - (i % 2) * 6} s={1.1} />
      ))}
    </L>
  </Scene>
);

const halloween = (
  <Scene sky={C.fg}>
    <Moon cx={1060} cy={70} r={48} c={C.a} />
    <L>
      <Bat cx={300} cy={60} s={1.2} c={C.s} />
      <Bat cx={420} cy={36} s={0.8} c={C.s} />
      <Bat cx={960} cy={120} s={0.9} c={C.s} />
      <Bat cx={1160} cy={40} s={1} c={C.s} />
      <Ghost cx={160} cy={90} s={1.1} />
    </L>
    <L>
      <Hill y={170} amp={18} fill={C.s} flip />
      <House x={590} base={180} c={mix(C.fg, C.s, 70)} win={C.a} />
    </L>
    <L>
      <Hill y={196} amp={10} fill={mix(C.p, C.fg, 50)} />
      <Pumpkin cx={480} cy={186} r={26} face />
      <Pumpkin cx={530} cy={196} r={16} />
      <Pumpkin cx={810} cy={188} r={24} face />
      <Pumpkin cx={360} cy={198} r={14} />
      <Pumpkin cx={920} cy={196} r={18} face />
    </L>
  </Scene>
);

const spring = (
  <Scene sky={mix(C.s, C.bg, 30)}>
    <Sun cx={1130} cy={56} r={28} c={C.a} />
    <L>
      <Cloud cx={200} cy={50} s={1.1} />
      <Cloud cx={880} cy={40} s={0.8} />
      <Butterfly cx={420} cy={80} s={1.2} c={C.p} />
      <Butterfly cx={1000} cy={110} s={0.9} c={mix(C.p, C.a, 50)} />
    </L>
    <L>
      <Hill y={160} amp={18} fill={C.s} flip />
      <RoundTree x={120} base={170} h={110} c={mix(C.p, C.bg, 55)} />
      <RoundTree x={1210} base={165} h={95} c={mix(C.p, C.bg, 55)} />
    </L>
    <L>
      <Hill y={192} amp={10} fill={mix(C.s, C.fg, 70)} />
      {[300, 380, 470, 560, 720, 800, 890, 980].map((x, i) => (
        <g key={x}>
          <Stem x={x} y={210} h={40 + (i % 3) * 12} c={C.fg} />
          <Flower cx={x} cy={170 - (i % 3) * 12} r={14} petal={i % 2 ? C.p : C.a} center={i % 2 ? C.a : C.p} />
        </g>
      ))}
      <Flower cx={640} cy={140} r={36} petal={C.p} center={C.a} n={6} />
      <Stem x={640} y={210} h={70} c={C.fg} />
    </L>
  </Scene>
);

const summer = (
  <Scene sky={mix(C.s, C.bg, 55)}>
    <L>
      <Sun cx={640} cy={95} r={54} c={C.a} />
      <Cloud cx={260} cy={56} s={0.9} />
      <Cloud cx={1040} cy={48} s={1.1} />
    </L>
    <L>
      <path d={`M0 160 ${Array.from({ length: 17 }, (_, i) => `Q${i * 80 + 40} 146 ${i * 80 + 80} 160`).join(" ")} V220 H0Z`} fill={C.s} />
    </L>
    <L>
      <path d={`M0 180 ${Array.from({ length: 17 }, (_, i) => `Q${i * 80 + 40} 168 ${i * 80 + 80} 180`).join(" ")} V220 H0Z`} fill={mix(C.s, C.fg, 70)} />
    </L>
    <L>
      <Hill y={200} amp={8} fill={C.a} />
      <Watermelon cx={420} cy={192} r={34} />
      <Watermelon cx={880} cy={196} r={26} />
      <Mango cx={520} cy={190} s={1} />
      <Mango cx={780} cy={192} s={0.85} />
      <Umbrella cx={180} cy={130} r={60} c={C.p} />
      <Umbrella cx={1110} cy={136} r={50} c={mix(C.p, C.a, 40)} />
    </L>
  </Scene>
);

const monsoon = (
  <Scene sky={C.s}>
    <g stroke={C.bg} strokeWidth={3} strokeLinecap="round" opacity={0.7}>
      {Array.from({ length: 40 }, (_, i) => (
        <line key={i} x1={(i * 33) % W} y1={60 + ((i * 17) % 70)} x2={((i * 33) % W) - 6} y2={76 + ((i * 17) % 70)} />
      ))}
    </g>
    <L>
      <Cloud cx={160} cy={40} s={1.6} c={C.bg} />
      <Cloud cx={520} cy={30} s={1.2} c={mix(C.bg, C.p, 70)} />
      <Cloud cx={880} cy={42} s={1.5} c={C.bg} />
      <Cloud cx={1180} cy={30} s={1.2} c={mix(C.bg, C.p, 70)} />
    </L>
    <L>
      <Hill y={176} amp={14} fill={C.p} flip />
      <Umbrella cx={1000} cy={130} r={46} c={C.a} />
    </L>
    <L>
      <Hill y={196} amp={8} fill={mix(C.p, C.fg, 60)} />
      <PaperBoat cx={460} cy={186} s={1.2} />
      <PaperBoat cx={720} cy={192} s={0.9} c={C.a} />
      <PaperBoat cx={260} cy={196} s={0.7} />
      <circle cx={580} cy={204} r={18} fill="none" stroke={C.bg} strokeWidth={2} />
      <circle cx={580} cy={204} r={30} fill="none" stroke={C.bg} strokeWidth={1.5} opacity={0.6} />
    </L>
  </Scene>
);

const autumn = (
  <Scene sky={C.a}>
    <L>
      {[[120, 50, 20], [330, 90, -30], [520, 40, 60], [770, 70, -10], [960, 46, 40], [1180, 90, -50]].map(([x, y, r], i) => (
        <Maple key={x} cx={x} cy={y} s={1} rot={r} c={i % 2 ? C.p : C.s} />
      ))}
    </L>
    <L>
      <Hill y={156} amp={18} fill={mix(C.p, C.a, 60)} flip />
      <RoundTree x={200} base={170} h={120} c={C.p} />
      <RoundTree x={290} base={176} h={86} c={C.s} />
      <RoundTree x={1000} base={172} h={110} c={C.s} />
      <RoundTree x={1100} base={170} h={130} c={C.p} />
    </L>
    <L>
      <Hill y={192} amp={10} fill={mix(C.s, C.fg, 70)} />
      <Mushroom cx={560} base={200} s={1.2} />
      <Mushroom cx={610} base={204} s={0.8} />
      <Pumpkin cx={720} cy={190} r={22} />
      <Pumpkin cx={770} cy={198} r={14} />
      {[[420, 196, 30], [880, 198, -40], [480, 204, 80]].map(([x, y, r]) => (
        <Leaf key={x} cx={x} cy={y} s={1} rot={r} c={C.a} />
      ))}
    </L>
  </Scene>
);

const winter = (
  <Scene sky={C.p}>
    {[[80, 40], [300, 70], [520, 30], [760, 60], [980, 36], [1200, 70], [180, 110], [1080, 120]].map(([x, y], i) => (
      <Snowflake key={x} cx={x} cy={y} r={6 + (i % 3) * 4} w={2.5} />
    ))}
    <L>
      <Mountain x={260} base={190} w={420} h={140} c={C.s} cap={C.bg} />
      <Mountain x={1010} base={190} w={480} h={160} c={C.s} cap={C.bg} />
      <Mountain x={640} base={190} w={360} h={110} c={mix(C.s, C.fg, 70)} cap={C.bg} />
    </L>
    <L>
      <Hill y={180} amp={12} fill={C.a} flip />
      {[90, 150, 1130, 1190, 1240].map((x, i) => (
        <Pine key={x} x={x} base={190} h={60 + (i % 2) * 24} c={C.fg} cap={C.bg} />
      ))}
    </L>
    <L>
      <Snowman cx={640} base={196} s={1.15} />
      <Hill y={200} amp={8} fill={C.bg} />
      <Present x={760} y={182} w={40} h={26} box={C.p} rib={C.a} />
    </L>
  </Scene>
);

/* ── Garlands (one strip along the top of every page) ─────────────────── */

type Orn = "bauble" | "berry" | "heart" | "flag" | "marigold" | "bulb" | "flower" | "leaf" | "drop" | "flake" | "star" | "bat";

function ornament(kind: Orn, x: number, y: number, c: string, key: string) {
  switch (kind) {
    case "bauble":
      return (
        <g key={key}>
          <line x1={x} y1={y} x2={x} y2={y + 6} stroke={C.fg} strokeWidth={1.5} />
          <rect x={x - 3} y={y + 5} width={6} height={4} fill={C.a} />
          <circle cx={x} cy={y + 15} r={7} fill={c} />
        </g>
      );
    case "berry":
      return <circle key={key} cx={x} cy={y} r={4.5} fill={c} />;
    case "heart":
      return <Heart key={key} cx={x} cy={y + 9} s={0.7} c={c} />;
    case "flag":
      return <path key={key} d={`M${x - 12} ${y - 1} H${x + 12} L${x} ${y + 20}Z`} fill={c} />;
    case "marigold":
      return (
        <g key={key}>
          <line x1={x} y1={y} x2={x} y2={y + 26} stroke={C.s} strokeWidth={2} />
          <circle cx={x} cy={y + 6} r={6} fill={c} stroke={mix(c, C.p, 50)} strokeWidth={2.5} strokeDasharray="2 2" />
          <circle cx={x} cy={y + 18} r={6} fill={c} stroke={mix(c, C.p, 50)} strokeWidth={2.5} strokeDasharray="2 2" />
        </g>
      );
    case "bulb":
      return (
        <g key={key}>
          <rect x={x - 3} y={y} width={6} height={5} fill={C.fg} />
          <ellipse cx={x} cy={y + 12} rx={5} ry={8} fill={c} />
        </g>
      );
    case "flower":
      return <Flower key={key} cx={x} cy={y + 2} r={8} petal={c} center={C.a} />;
    case "leaf":
      return <Leaf key={key} cx={x} cy={y + 8} s={0.75} rot={(x * 7) % 60 - 30} c={c} />;
    case "drop":
      return <path key={key} d={`M${x} ${y + 2} C${x + 7} ${y + 12} ${x + 6} ${y + 20} ${x} ${y + 20} C${x - 6} ${y + 20} ${x - 7} ${y + 12} ${x} ${y + 2}Z`} fill={c} />;
    case "flake":
      return <Snowflake key={key} cx={x} cy={y + 10} r={7} c={c} w={2} />;
    case "star":
      return <Star key={key} cx={x} cy={y + 9} r={7} c={c} />;
    case "bat":
      return <Bat key={key} cx={x} cy={y + 8} s={0.5} c={c} />;
  }
}

function Garland({ rope, ropeW = 2, orns, colors }: { rope: string; ropeW?: number; orns: Orn[]; colors: string[] }) {
  const swag = 160;
  const pts = [0.25, 0.5, 0.75];
  const yAt = (t: number) => (1 - t) ** 2 * 6 + 2 * (1 - t) * t * 30 + t * t * 6;
  let n = 0;
  return (
    <svg viewBox="0 0 1280 44" preserveAspectRatio="xMidYMin slice" className="block h-11 w-full" aria-hidden>
      <path d={`M0 6 ${Array.from({ length: 8 }, (_, i) => `Q${i * swag + swag / 2} 30 ${(i + 1) * swag} 6`).join(" ")}`} stroke={rope} strokeWidth={ropeW} strokeLinecap="round" fill="none" />
      {Array.from({ length: 8 }, (_, i) =>
        pts.map((t) => {
          const k = n++;
          return ornament(orns[k % orns.length], i * swag + t * swag, yAt(t), colors[k % colors.length], `${i}-${t}`);
        }),
      )}
    </svg>
  );
}

/* ── Logo marks and corner peekers ────────────────────────────────────── */

const Gingerbread = () => (
  <svg viewBox="0 0 100 120" className="h-full w-full">
    <path d="M50 8a16 16 0 0 1 14 24h18a8 8 0 0 1 0 16H66v20l14 30a8 8 0 0 1-14 6L50 82 34 104a8 8 0 0 1-14-6l14-30V48H18a8 8 0 0 1 0-16h18A16 16 0 0 1 50 8z" fill="oklch(0.6 0.12 55)" />
    <circle cx="44" cy="22" r="2.5" fill={C.fg} />
    <circle cx="56" cy="22" r="2.5" fill={C.fg} />
    <path d="M44 29q6 4 12 0" stroke={C.bg} strokeWidth="2" fill="none" />
    <path d="M22 40h8M70 40h8M30 96l6 -8M64 88l6 8" stroke={C.bg} strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="50" cy="50" r="3" fill={C.p} />
    <circle cx="50" cy="62" r="3" fill={C.s} />
  </svg>
);

/** A small drawing in a 100 × 100 box. */
const Mini = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
    {children}
  </svg>
);

/* ── Falling shapes ───────────────────────────────────────────────────── */

export type FallKind = "snow" | "confetti" | "heart" | "petal" | "colour" | "spark" | "leaf" | "drop" | "bat";

export function FallPiece({ kind, i }: { kind: FallKind; i: number }) {
  const palette = [C.p, C.s, C.a];
  const c = palette[i % 3];
  return (
    <svg viewBox="-20 -20 40 40" className="block h-full w-full">
      {kind === "snow" ? <Snowflake cx={0} cy={0} r={15} c={mix(C.s, C.bg, 55)} w={3} /> : null}
      {kind === "confetti" ? <rect x={-6} y={-12} width={12} height={24} fill={c} /> : null}
      {kind === "heart" ? <Heart cx={0} cy={0} s={1.2} c={i % 2 ? C.p : C.s} /> : null}
      {kind === "petal" ? <ellipse cx={0} cy={0} rx={9} ry={15} fill={i % 2 ? C.p : mix(C.p, C.bg, 50)} /> : null}
      {kind === "colour" ? <circle cx={0} cy={0} r={i % 2 ? 12 : 8} fill={c} /> : null}
      {kind === "spark" ? <Star cx={0} cy={0} r={15} c={C.a} /> : null}
      {kind === "leaf" ? <Maple cx={0} cy={-2} s={0.9} c={i % 2 ? C.p : C.s} /> : null}
      {kind === "drop" ? <path d="M0 -15 C10 0 9 14 0 14 C-9 14 -10 0 0 -15Z" fill={mix(C.s, C.bg, 60)} /> : null}
      {kind === "bat" ? <Bat cx={0} cy={0} s={0.7} c={C.fg} /> : null}
    </svg>
  );
}

/* ── Everything for each wrapper ──────────────────────────────────────── */

type Art = {
  scene: ReactNode;
  garland: ReactNode;
  mark: ReactNode;
  corner?: ReactNode;
  fall?: FallKind;
};

export const ART: Record<string, Art> = {
  christmas: {
    scene: christmas,
    garland: <Garland rope={mix(C.fg, C.s, 50)} ropeW={9} orns={["berry", "bauble", "berry"]} colors={[C.p, C.a, C.p, C.bg]} />,
    mark: <Mini><Tree x={50} base={88} h={80} w={74} /></Mini>,
    corner: <Gingerbread />,
    fall: "snow",
  },
  christmaseve: {
    scene: christmasEve,
    garland: <Garland rope={C.fg} ropeW={2} orns={["flag", "bauble", "flag"]} colors={[C.p, C.a, C.bg, C.s]} />,
    mark: <Mini><Star cx={50} cy={52} r={40} /></Mini>,
    corner: <Gingerbread />,
    fall: "snow",
  },
  newyear: {
    scene: <NewYear />,
    garland: <Garland rope={C.fg} orns={["flag", "star", "flag"]} colors={[C.p, C.a, C.s]} />,
    mark: <Mini><Star cx={50} cy={52} r={40} /></Mini>,
    corner: <Mini><Firework cx={50} cy={50} r={40} c={C.p} /></Mini>,
    fall: "confetti",
  },
  valentine: {
    scene: valentine,
    garland: <Garland rope={C.fg} orns={["heart"]} colors={[C.p, C.s, mix(C.p, C.fg, 70)]} />,
    mark: <Mini><Heart cx={50} cy={50} s={3.2} c={C.bg} /></Mini>,
    corner: <Mini><Envelope cx={50} cy={55} s={1.3} /></Mini>,
    fall: "heart",
  },
  holi: {
    scene: holi,
    garland: <Garland rope={C.fg} orns={["flag"]} colors={[C.p, C.a, C.s, mix(C.s, C.a, 40), mix(C.p, C.a, 50)]} />,
    mark: <Mini><Splash cx={50} cy={50} r={26} c={C.a} /></Mini>,
    corner: <Mini><Thali cx={50} cy={60} s={0.8} /></Mini>,
    fall: "colour",
  },
  navratri: {
    scene: navratri,
    garland: <Garland rope={C.s} orns={["marigold", "leaf", "marigold"]} colors={[C.a, C.s, mix(C.p, C.a, 40)]} />,
    mark: <Mini><Dandiya cx={50} cy={50} s={1.15} /></Mini>,
    corner: <Mini><Rangoli cx={50} cy={50} r={44} /></Mini>,
    fall: "petal",
  },
  diwali: {
    scene: diwali,
    garland: <Garland rope={C.fg} orns={["bulb", "marigold", "bulb"]} colors={[C.a, mix(C.p, C.a, 40), C.p]} />,
    mark: <Mini><Diya cx={50} cy={66} s={1.5} /></Mini>,
    corner: <Mini><Diya cx={50} cy={70} s={1.6} /></Mini>,
    fall: "spark",
  },
  halloween: {
    scene: halloween,
    garland: <Garland rope={C.fg} orns={["flag", "bat", "flag"]} colors={[C.p, C.fg, C.s]} />,
    mark: <Mini><Pumpkin cx={50} cy={56} r={34} face /></Mini>,
    corner: <Mini><Ghost cx={50} cy={54} s={2} outline /></Mini>,
    fall: "bat",
  },
  spring: {
    scene: spring,
    garland: <Garland rope={C.s} ropeW={3} orns={["flower", "leaf", "flower"]} colors={[C.p, C.s, mix(C.p, C.a, 40)]} />,
    mark: <Mini><Flower cx={50} cy={50} r={40} petal={C.bg} center={C.a} /></Mini>,
    corner: <Mini><Butterfly cx={50} cy={50} s={2.6} /></Mini>,
    fall: "petal",
  },
  summer: {
    scene: summer,
    garland: <Garland rope={C.fg} orns={["flag"]} colors={[C.p, C.a, C.s]} />,
    mark: <Mini><Sun cx={50} cy={50} r={26} /></Mini>,
    corner: <Mini><Mango cx={50} cy={58} s={1.6} /></Mini>,
  },
  monsoon: {
    scene: monsoon,
    garland: <Garland rope={C.fg} orns={["drop"]} colors={[C.s, C.p, mix(C.s, C.bg, 50)]} />,
    mark: <Mini><Cloud cx={50} cy={50} s={1.1} /></Mini>,
    corner: <Mini><PaperBoat cx={50} cy={60} s={1.3} c={C.a} /></Mini>,
    fall: "drop",
  },
  autumn: {
    scene: autumn,
    garland: <Garland rope={C.fg} orns={["leaf"]} colors={[C.p, C.s, C.a]} />,
    mark: <Mini><Maple cx={50} cy={46} s={2.6} c={C.bg} /></Mini>,
    corner: <Mini><Mushroom cx={50} base={92} s={2} /></Mini>,
    fall: "leaf",
  },
  winter: {
    scene: winter,
    garland: <Garland rope={C.fg} orns={["flake", "berry", "flake"]} colors={[C.p, C.s]} />,
    mark: <Mini><Snowflake cx={50} cy={50} r={38} w={7} /></Mini>,
    corner: <Mini><Pine x={50} base={96} h={90} c={C.fg} cap={C.bg} /></Mini>,
    fall: "snow",
  },
};

/** The paper-cut scene that sits along the top of the Dashboard. */
export function WrapperHero({ id }: { id: string }) {
  const art = ART[id];
  if (!art) return null;
  return <div aria-hidden className="wrapper-hero">{art.scene}</div>;
}

export function WrapperMark({ id }: { id: string }) {
  return ART[id]?.mark ?? null;
}

export function WrapperCorner({ id }: { id: string }) {
  const corner = ART[id]?.corner;
  if (!corner) return null;
  return <div aria-hidden className="wrapper-corner">{corner}</div>;
}

export function WrapperGarlandArt({ id }: { id: string }) {
  const g = ART[id]?.garland;
  if (!g) return null;
  return <div aria-hidden className="wrapper-garland">{g}</div>;
}
