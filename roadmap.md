# Roadmap

- [x] Update the app palette to misty hot pink, lavender, green, and blue.
- [x] Add in-app banner image generation and a saved library for later rotation.
- [x] Receive order data from https://rose-inventory-garden.lovable.app (POST /api/public/orders, shared X-Gateway-Auth-Token, dedupes on order_id/external_id).
- [ ] Record the supplied finished bra and brief orders using the Indian size charts; blocked on the Designer Breathable Brief chart having no chart size 6 (Indian size 2) — do not assume a substitute recipe.
- [ ] Give Rose the endpoint details: POST to /api/public/orders with header X-Gateway-Auth-Token (same key as fabric sync) and body { "orders": [{ "design", "product_type", "size", "quantity", "order_id" }] }.
- [ ] Sync area charts from https://pattern-breath-master.lovable.app (pull its public designs/pieces/area-values into the Patterns library; update existing charts, add new patterns).
- [ ] Remove the redundant "Closure / band fabric" category — band and closure fabrics now have separate entries; migrate any rows using it.
- [ ] Remember fabric width per material; stock entries add length in metres (e.g. width 50 cm + 1.5 m → cm² auto-computed). Allow setting width for existing fabrics that lack it.
- [ ] Add configurable fabric-area wastage (10% to one-third) to manual and Rose deductions and their itemized preview.
- [ ] Lodge completed and unfinished orders manually and from Rose, using each design's latest synced area chart with an itemized preview.
- [ ] Lodge returns manually and from Rose into ready-made stock; fulfil later orders from ready-made or unfinished pieces without deducting raw materials again.
- [ ] Sync the corrected brief chart, including Indian size 2 (chart key 6), and verify manual and Rose order flows end to end.
- [ ] Track orders that were returned or partially finished (from Rose) so future orders can reuse an unfinished piece or repeat an already-made size.
- [ ] Track returned Flipkart and personal orders in ready-made stock; allow later orders to use returned pieces without deducting raw materials again.
- [ ] Use each design's latest synced area chart for every new manual and Rose order; show the exact itemized deductions before recording.
- [ ] Include closure fabric usage (~200 cm² per bra) in cost/deduction calculations everywhere.
- [ ] Easier purchase entry: buy fabrics "as purchased" (e.g. 20 m of undyed closure fabric at ₹70/m) without manual cm² math — propose and implement the best flow.
