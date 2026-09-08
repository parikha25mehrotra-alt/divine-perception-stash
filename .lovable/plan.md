# Divine Perception 11:11 — Raw Material Inventory

A fresh, vibrant cartoon-pop rebuild of your draft inventory tool: same numbers and
formulas, much better categorisation, navigation, images and animation. No sign-in.

## What the site will have

**Home / Dashboard**
- Playful hero with your brand mark, animated illustrated shopfront-style scene
  (inspired by the image you attached: pastel pinks/teals, thick outlines, halftone
  texture, warm lantern glow).
- Live counters: total materials, low-stock alerts, total stock value, units you can
  still make.
- Alert shelf: every material at or below its threshold, colour-tiered
  (healthy / low / critical), with supplier name and phone to reorder.

**Materials (categorised navigation)**
Grouped into six shelves so nothing is a flat list:
- Fabrics — main, inner, closure, band, closure-band
- Elastics — foldover, band
- Hardware — rings, sliders, hooks, eyes
- Threads
- Stickers — bra, brief
- Packaging — boxes, courier bags, packaging bags, fabric labels

Each shelf: search, sort, colour swatch cards, quantity editing, low-stock badge,
supplier and cost per unit, stock value. Big categories (90 bra stickers) get
sub-filters and quick jump.

**Designs**
All 15 designs with their linked main / inner / closure / band fabric and elastics,
per-design yield and cost, active toggle.

**Orders**
Record a sale (design, bra or brief, size, quantity), which automatically deducts
the right amount of every material using your consumption charts. Order history
with undo.

**Yield calculator**
Per design and size: how many units you can build, which material runs out first,
full cost breakdown with the "how is this calculated" explainer kept from the draft.

The Platforms tab is removed. Its useful parts (placeholder listing stock, hard-stop
rule) move into the design cards and the sync screen below.

## Stock from your spreadsheet

Your `materials_1.csv` (220 materials) plus the extra items in the draft's data file
are imported once as the starting stock. After that you edit quantities in the site,
record orders, and can export back to a spreadsheet at any time. You can also re-import
a sheet later if you ever want to reset from Excel.

## Talking to your other app (design-driven-sync)

You said it needs very little — orders and main fabrics. Suggested approach:

1. This site becomes the source of truth and exposes two small public endpoints,
   protected by a shared secret key:
   - **read**: for each design — main fabric name, remaining stock, units still
     buildable, and whether the listing should be paused (hard-stop rule).
   - **write**: the other app posts an order (design, product type, size, quantity)
     and this site deducts the materials automatically and logs it.
2. A **Sync** screen here shows the connection status, the exact link and key to paste
   into the other app, a live preview of what it will see, and a log of every order
   received.
3. Until the other app is wired up, the same screen lets you paste or type platform
   demand manually, so nothing is blocked.

To make that work — and so your stock is shared, not stuck in one browser — the site
needs a backend (Lovable Cloud). It stays open with no sign-in, and the sync endpoints
are protected by the shared key.

## Look and feel

- Vibrant cartoon pop: candy pink, teal, lilac, gold; thick ink outlines, soft
  halftone shading, rounded chunky cards, hand-lettered display headings.
- Custom illustrated artwork generated for the site: a hero shopfront scene, one
  friendly icon-illustration per material shelf, empty-state and celebration art.
- Fresh animation: cards that pop in on scroll, shelves that slide open, counters that
  roll up, a bounce when stock is added, a wobble-and-glow alert when something goes
  critical, confetti when an order is logged. Motion stays quick and never blocks work.

## Technical notes

- TanStack Start + Tailwind, Lovable Cloud (Postgres) for materials, designs, orders
  and the sync log; public tables, no auth, sync endpoints guarded by a secret.
- Consumption maths ported verbatim from your draft: bra main-fabric and band-cloth
  area maps, foldover and band elastic per band size, brief size table, inner-fabric
  factor, fixed hardware counts, and the existing cost-breakdown and yield functions.
- Seed migration inserts the CSV materials and the 15 designs literally, so the first
  screen is already populated.
- Excel import/export via client-side sheet parsing; endpoints live under
  `/api/public/*` with token verification.

## Open item

The exact URL/key handshake with design-driven-sync — I'll build this side and give you
the link and key to paste into that app; if it can't accept them, the manual entry
screen covers it.
