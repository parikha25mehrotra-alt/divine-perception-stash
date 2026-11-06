<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- Order-deduction logic lives in `src/lib/deductions.ts` (pure: saved pattern charts, wastage/cost settings, design thread resolution, `planDeductions`). `inventory-store.ts` re-exports it for the UI; server routes import `deductions.ts` directly. Why: both manual and Rose orders must use identical current recipes, and server routes must not import the browser Supabase client.
- Public server routes under `src/routes/api/public/` authenticate with the shared `FABRIC_SYNC_TOKEN` via the `X-Gateway-Auth-Token` header.
- Pattern charts sync pulls from Pattern Breath Master's public Data API (`src/lib/pattern-sync.functions.ts`, PBM_BASE/PBM_KEY constants) and overwrites the matched pattern's fabric areas on every sync; keep elastic values (foldover, band_elastic) locally merged, never synced. Why: the charts site only stores fabric areas.
- Brief area-chart keys are AU sizes (Indian brief size + 4); `BRIEF_IN_TO_CHART` in `deductions.ts` is the single mapping. New brief charts from any source must be keyed this way.
