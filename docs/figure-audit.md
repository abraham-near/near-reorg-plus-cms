# Figure audit (temporary)

Shows which figures on the site update on their own and which are still fixed in the code. Remove it before launch.

## Use

Add `?figures=on` to any page address, for example `/analytics?figures=on`.

- **Green box:** the figure is read from Dune (or from the last read saved in the database).
- **Red box:** the figure should update but is fixed in the code. This includes a Dune figure that fell back to the snapshot in `src/lib/figures.ts`.
- **Yellow box:** a static claim (finality, block time, TPS, years on mainnet, uptime, shards, transaction fee) whose value or source still has to be settled.
- **No box:** any other number.

The parameter stays in the address while you move around the site: after each page change it is added back. To turn the audit off, delete `?figures=on` from the address and load the page. Visitors who don't add the parameter see nothing. Links inside the site carry it too, including one opened in a new tab.

## How it works

- `src/lib/figure-audit.ts`: `mark()` and `stale()` and `fixed()` append an invisible character after a figure: U+2063 for live, U+2064 for should-update, U+2062 for static claims. `staleAttr` and `figureAttr` set `data-figure` on an element whose numbers all count.
- `src/components/figures/FigureAudit.tsx`: reads the parameter and draws the boxes on a layer above the page. It never changes the page.
- The marks are in the HTML for every visitor. They don't show, but they are copied along with the text, which is why this has to come out before launch.

## Remove

1. Delete `src/components/figures/FigureAudit.tsx` and this file.
2. In `src/app/(site)/layout.tsx`, delete the `FigureAudit` import and `<FigureAudit />`.
3. Delete `src/lib/figure-audit.ts`, then fix the imports it leaves broken (`npm run typecheck` lists them):
   - `mark(x)`, `stale(x)` and `fixed(x)` become `x`.
   - `${markOf(...)}` becomes an empty string; delete it.
   - `data-figure={...}` attributes are deleted.
   - Files: `src/lib/dune/figures.ts` (`markIntents`), `src/components/figures/IntentsReach.tsx`, `src/components/v4/Stack.tsx`, `src/components/v4/Rail.tsx`, `src/components/v4/revenue/d/RevenueD.tsx`, `src/components/analytics/x/AnalyticsX.tsx`, `src/components/chain-abstraction/content.ts`, `src/lib/figures.ts` (`NETWORK`), `src/components/v4/content.tsx`, `src/components/v3/proof-deeper/ProofDeeper.tsx`, `src/components/protocol/content.ts`, `src/components/protocol/final/ProtocolFinal.tsx`.
4. Run `npm run lint`, `npm run typecheck` and `npm test`.
