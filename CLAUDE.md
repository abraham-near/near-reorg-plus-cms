@AGENTS.md

# near-reorg-plus-cms: notes for Claude

Read `README.md` first. It lists the site's final pages and their addresses, and how a new page or version is added. The CMS has its own guide in `src/cms/README.md`.

- **Final pages vs explorations:**
  - The final pages are listed in `src/lib/final-pages.ts` (the sitemap and `npm run check:grid` read it). There is no `/index` or `/extra` catalog any more (removed Dec 15, 2026).
  - New versions and explorations go under their own route, for example `/contact-b`.
  - Don't replace a final page until the user chooses the new version. Then follow "When a version is chosen" in the README: the final address, a redirect from the old one, the list in `src/lib/final-pages.ts`, the header and footer links.
- **Shell and type:**
  - Pages use `BlogShell` (the homepage's spread header and the footer).
  - Headings get Montreal Book and the Kepler Condensed accent from `src/app/globals.css`; use the font variables, never literal family names.
- **Boundaries:**
  - The site (`src/app/(site)`, `src/components`) and the CMS (`src/app/(cms)`, `src/cms`) don't import each other. Lint enforces this.
  - Home v7 (`src/components/v7`) is Lawrence's; coordinate before changing it.
- **Media:** big media goes to the bucket and is served from `/cms/...`; never commit large videos. Never print or commit secrets (`.env`, Railway variables, tokens).
- **Before handing back:** `npm run lint`, `npm run typecheck` (or `npx tsc --noEmit`), `npm test`. After touching the ruled grid (rows, spacers, sections), `npm run check:grid` with the dev server on port 3300: no doubled lines, no bare paper between rows. Commit only when asked. `main` deploys to production on push.
