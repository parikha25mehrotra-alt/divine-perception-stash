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

## Feeding fabric levels to design-driven-sync

This site is the source of fabric levels and reports raw square-centimetres only —
no yields, no unit counts — so no calculation is duplicated on the other side.

1. **Push (primary, instant).** Whenever a main fabric level changes — stock edit,
   spreadsheet import, or an order deduction — this site sends
   `POST https://design-driven-sync.lovable.app/api/public/webhooks/fabric-levels`
   with the `X-Gateway-Auth-Token` header and a body of
   `{ "levels": [{ "design": "Pink Sherbet", "main_fabric_cm2": 22755 }] }`,
   covering every active design.
2. **Pull (fallback).** This site also publishes the same list at
   `/api/public/fabric-levels`, so the other app's 15-minute check can pick it up if a
   push is ever missed.
3. A **Sync** screen shows connection status, a live preview of exactly what is sent,
   a "send now" button, and a log of every push with its result, so failures are
   visible and re-sendable.

The auth token is stored securely as a project secret — you'll paste the same value
that the other app expects. For the stock itself to be shared (not stuck in one
browser) the site needs a backend (Lovable Cloud); it stays open with no sign-in.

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
