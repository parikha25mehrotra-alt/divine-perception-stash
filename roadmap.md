# Roadmap

- [x] Update the app palette to misty hot pink, lavender, green, and blue.
- [x] Add in-app banner image generation and a saved library for later rotation.
- [x] Receive order data from https://rose-inventory-garden.lovable.app (POST /api/public/orders, shared X-Gateway-Auth-Token, dedupes on order_id/external_id).
- [ ] Import the Dec 2026 handoff: record made and cancelled lingerie orders, deduct recorded cuts, add returns to ready-made stock, apply the answered fabric-only chart adjustments, and defer unavailable white band/closure fabric.
- [ ] Give Rose the endpoint details: POST to /api/public/orders with header X-Gateway-Auth-Token (same key as fabric sync) and body { "orders": [{ "design", "product_type", "size", "quantity", "order_id", "status", "fulfillment" }] }.
- [x] Sync area charts from https://pattern-breath-master.lovable.app, including Indian brief size 2 (chart key 6).
- [ ] Remove the redundant "Closure / band fabric" category — band and closure fabrics now have separate entries; migrate any rows using it.
- [x] Remember fabric width per material and add stock as width × metres with automatic cm² and cost calculations.
- [x] Add per-design thread selection; default to the thread matching the design's elastic colour instead of White 1 for every design.
- [x] Add a list view to the Designs screen alongside the current cards.
- [x] Show ready-made and unfinished stock as compact design/size/quantity tables for quick availability checks.
- [x] Add configurable fabric-area wastage (10% to one-third) to manual and Rose deductions and their itemized preview.
- [x] Lodge completed and unfinished orders manually and from Rose, using each design's latest synced area chart with an itemized preview.
- [x] Lodge returns manually and from Rose into ready-made stock; fulfil later orders from ready-made or unfinished pieces without deducting raw materials again.
- [x] Include closure fabric usage (~200 cm² per bra) in cost/deduction calculations everywhere.
- [x] Verify manual and Rose order flows end to end, including duplicate-return protection and no second deduction when finishing or using ready stock.
