# near-reorg-plus-cms

The new near.org: the site's pages and the NEAR CMS (the blog's back office) in one Next.js 16 app. Production deploys from `main` on Railway: https://near-reorg-plus-cms-last-version.up.railway.app

- The site's final pages are listed in `src/lib/final-pages.ts` (the sitemap and `npm run check:grid` read it). Since Dec 15, 2026 there is no catalog of versions (`/index` and `/extra` were removed); a version being explored lives at its own address until it is chosen or dropped.
- The CMS has its own guide: [`src/cms/README.md`](src/cms/README.md). It covers roles, the editor, the Claude connector and the API.

## The site today

| Address | Page | Code |
|---|---|---|
| `/` | **Homepage**: since Dec 15, 2026 (D504) home v13, Lawrence's pullback: "NEAR is private" and the cycling word over the mountain-and-lake plate, its water simulated in code, the camera pulling back as you scroll (`src/components/v7/pullback`, through `PullbackPage`'s `privHero`; `/home-v13` redirects here). Then, in home v7's order: the rail, the dark Stack turning in 3D, Real Usage, proof and Go deeper. The earlier homes (v7–v12) were removed on Dec 15, 2026; their addresses redirect to `/`. | `src/components/v7/pullback` (on pieces of v1–v7) |
| `/blog` | **Blog**: version E (Lawrence's choice). The CMS's posts, the lead post always on screen, All / Blog / Press / Watch as large words, tag pills you can combine (the CMS's tags, with NEAR AI, NEAR Intents, near.com and NEAR Protocol first), and the homepage's ruled cards with date and tags, nine at a time. Its search looks at the cards at once, then inside the posts and the videos' transcripts on the server (`GET /api/blog/search`, `src/lib/blog/search.ts`), and shows the passage it found. | `src/components/blog/e` |
| `/blog/<slug>` | **Blog post**: layout B (Cover) by default; `?layout=a\|c\|d` shows A, C or D; a video post opens in the video layout (V). | `src/components/v3/post` |
| `/near-foundation` | **NEAR Foundation**: Foundation E (Living columns), with F's pillars and F's Council. | `src/components/foundation/e` (+ `f`) |
| `/analytics` | **Analytics**: X (MVP, the Nov 19 review). Sample figures until the live feed lands. | `src/components/analytics/x` |
| `/economics` | **Economics**: X (MVP), from the October 2026 doc. | `src/components/economics/x` |
| `/history` | **History** ("From 2017 to now" in the menu): X (MVP). | `src/components/history/x` |
| `/community` | **Community**: X (MVP), from the October 2026 doc. Sample figures and events. | `src/components/community/x` |
| `/solutions` | **Solutions**: X (MVP), from the October 2026 doc's Solutions Hub. | `src/components/solutions/x` |
| `/research` | **Research**: X (MVP), the technical papers. | `src/components/research/x` |
| `/protocol` | **Protocol** (Stack in the menu): the final page (since Nov 25, 2026), after the team's Figma collage: the Vercel page's (near-homepage-directions /protocol) isometric hero, index, Private Shard, dark run (quantum, Chain Signatures, developers) and Go deeper, with version B's pinned chapter (Nightshade 3.0, dynamic resharding), Speed and lower sections. Copy from the October 2026 doc. Illustrative motion, not live data. | `src/components/protocol/final` (+ `b/parts.tsx`) |
| `/contact` | **Contact**: a short about, the form and NEAR's social links. Messages are saved in the database (`ContactMessage`, through `POST /api/contact`) and read in the CMS under Messages (admins only). | `src/components/contact` |
| any unknown address | **404**: A, "Lost in the mist". | `src/components/notfound/a` |
| `/design-system/proposed` | The type research and the proposal applied: a working page for the team, not in the menu or the sitemap. | `src/components/design-system/proposed` |
| `/admin` | The CMS. | `src/cms`, `src/app/(cms)` |
| `/r/<code>` | A **review link** from the CMS (Comments): opens the site with the comments widget for whoever holds it. Never indexed. | `src/cms/lib/review`, `src/components/review` |

### What changed (December 15, 2026)

- **Homepage:** home v13 (the pullback) is `/`.
- **Cleanup:** every page no page of the site linked to was removed, with the code only it used: the older versions of each page (`/<page>-a`…`-e`, `/blog-index-a…d`), the earlier homes (`/home-v7`…`-v12`), the hero studies (`/hero-a…h`, `/extra/hero-*`), the post prototypes (`/post-a…d`, `/post-v`), the tools (`/foundation-art/*`, `/solutions-d/plate`), the catalogs `/index` and `/extra` (with `/extra/buttons`) and the design system's pages but its proposal. Their addresses redirect to the page they were a version of (`redirects()` in `next.config.ts`). The branch `backup/2026-12-15-pre-cleanup` keeps all of it.
- **Footer:** the Official Rules link (to a page that never existed) is gone.

### What changed (November 2026)

- **Homepage:** home v9 is the first page (v7 at `/home-v7`; v8 at `/home-v8`, on `/extra`). Homes v1–v6 were removed, with the code and assets only they used. `/home-v1`…`/home-v6` redirect to `/`.
- **Removed pages:**
  - the blog directions A–L (J, which was `/blog` until E was chosen, is at `/blog-index-a`);
  - the 404 previews and designs B and C;
  - `/template`;
  - Analytics C;
  - Foundation A, B, C, D and F (`/foundation`, `/foundation-b`…`-f` redirect to `/near-foundation`).
- **Moved pages:**
  - Foundation E moved to `/near-foundation`. It now has F's pillars and F's Council, and no badges on its drawings. It still uses a few of B's and C's pieces (`foundation/b`, `foundation/c`).
  - Analytics C (the ruled grid) was `/analytics` until Nov 19, 2026; it is at `/analytics-c` again (with A, B, D and E at their letters).
  - Nov 19, 2026: the X versions became the menu's Analytics, Economics, History, Community, Solutions and Research at the plain addresses; Economics A, History C and Community B moved to `/economics-a`, `/history-c`, `/community-b`, and `/<page>-x` redirects to `/<page>`.
  - Old addresses redirect: see `redirects()` in `next.config.ts`.
- **Header:** every page uses the homepage's header. At the top of the page it is spread out (the wordmark, the menus and Get started sit at the margins). On the first scroll it gathers into the pill, and it stays on screen. Opening a menu at the top no longer gathers it. Menu links: Blog → `/blog`, NEAR Foundation → `/near-foundation`, Analytics → `/analytics`, History → `/history`, Economics → `/economics`, Community → `/community`, Contact → `/contact`.
- **Page transitions:** the browser's cross-document View Transitions (`src/styles/view-transitions.css`, loaded by the site's layout only): the header holds still while the page under it changes, and the next page is drawn up over the last like a curtain while the one behind sinks back and dims (transform and opacity only, so a page busy hydrating can't stall it). While it runs, the page's intros wait, and its sections below the first screen mount only once it ends. Chrome/Edge 126+ and Safari 18.2+; elsewhere pages simply load. Reduced motion: no animation.
- **Type:** every h1, h2 and h3 sets its words in PP Neue Montreal Book and its accent in Kepler Std Medium Condensed Italic Display, as in the hero (see "Building a page").
- **Contact:** rebuilt as about + form + social links.
- **Hero film:** home v7's film is served from the media bucket (see "Big media").

## Pages and versions

The final pages are listed in `src/lib/final-pages.ts`. There is no catalog page: a version being explored lives at its own address, reached by link.

### A new version of a page (an exploration)

1. **Route:** add it under `src/app/(site)/<page>-<letter>/page.tsx`, for example `/contact-b`.
   - Its code goes in `src/components/<page>/<letter>/`.
   - Wrap it in `BlogShell` (`src/components/v3/blog/BlogShell.tsx`), which gives it the site's header, footer and v3 values.
   - Keep it out of search: the `-<letter>` addresses are not in the sitemap; add the pattern to the noindex list in `next.config.ts` if it is new.
2. **Leave the final page alone** until the new version is chosen.

To share a picture of a page, `npm run capture -- <path> <out.webp>` (`scripts/capture.mjs`) saves its first screen at 1440×900 from the running dev server (`BASE`, default `http://localhost:3300`).

### When a version is chosen

1. **Address:** move it to the final address.
   - Rename the route folder, for example `git mv src/app/(site)/contact-b src/app/(site)/contact`, after moving the old one aside or deleting it.
   - Give the old address a redirect in `next.config.ts` → `redirects()`.
2. **List:** add the page to `src/lib/final-pages.ts` if it is new.
3. **Links:** make sure the header (`src/components/v3/header/links.ts`) and footer (`src/components/v3/footer/Footer.tsx`) link to the final address.
4. **Clean up:** delete versions nobody needs any more, with their components and pictures. Look for files nothing imports and assets nothing references before deleting.

## Building a page

- **Shell:**
  - `BlogShell` = `V3Header` (with `spread stay soft`) + `<main>` + `V3Footer`. There is no version switch on the pages: a version is reached at its own address.
  - `FixVersion v="v3"` sets the page's values (`html[data-version="v3"]`, `src/styles/versions.css`).
- **Type:**
  - Fonts load in `src/styles/fonts.ts`. Montreal Medium and Regular for the header load from `src/components/v3/header/font.ts`.
  - Mark the accent word in a heading with `<span className="accent">`.
  - `src/app/globals.css` re-points the font variables on every `h1`, `h2` and `h3`: the words in Montreal Book, the accent in Kepler Condensed, and monospaced labels keep their face. A new page gets this for free. Don't set `font-family` with a literal name on a heading; use the variables (`--sans-display`, `--font-text`, `--font-acc` …).
- **Pieces:**
  - the tokens in `src/styles/tokens.css`;
  - the blog's pieces (`src/components/v3/blog/blog.css`: `.bl-btn`, `.bl-link`, `.accent`);
  - Blog J's fields and rail (`v3/blog/j/blog-j.css`);
  - the ruled grid of the Foundation and Analytics pages.
  - the homepage's close (`src/components/shared/CloseScene.tsx`): "NEAR belongs to you" over the meadow, with the page's own line, buttons and optional newsletter. Put it after the page's component in the route; pass `ruled` on pages built on the ruled grid.
- **Motion:**
  - Use `useScrollMotion` (`src/lib/motion/scroll.ts`) for GSAP and ScrollTrigger, and respect reduced motion.
  - A heading that rises word by word: split it with SplitText **without masks** and tween each word from `{ yPercent: 40, autoAlpha: 0 }`. A mask clips the italic accent and the descenders while the words rise, and reverting it at the end makes the text jump.
- **Links:** use plain `<a>` between the site's pages, on purpose. Each page loads fresh, so one page's global CSS and boot never meet another's.
- **404:**
  - `src/app/global-not-found.tsx` handles any URL no route matches (`experimental.globalNotFound`).
  - `src/app/(site)/not-found.tsx` handles a page that calls `notFound()`.
  - Both render `NotFoundA`.

## The homepage (home v13)

- **Route and owner:** the homepage is `src/app/(site)/page.tsx`: `PullbackPage top="private"` with `WorldPullback` as its hero (`src/components/v7/pullback`, Lawrence's; coordinate with him before changing it). The earlier homes were removed on Dec 15, 2026 (`/home-v7`…`-v13` redirect to `/`; branch `backup/2026-12-15-pre-cleanup` keeps them).
- **Code:** `src/components/v7` builds the page from pieces of v1–v5:
  - `V1Page` and its boot (world, rail, Stack);
  - v4's rail and Stack;
  - v5's styles;
  - v3's header, footer and proof / Go deeper.
  These folders hold only what the homepage and the pages still use. Before deleting anything in them, check that nothing imports it.
- **Hero film:** `/cms/videos/home/home-hero-g1-timelapse-v2.mp4` (see "Big media").

## Performance (homepage)

The homepage boots a lot of motion; keep its first load light (Lighthouse desktop with CPU ×4 ≈ the production report):
- **Nothing heavy at first paint.** three.js loads on demand (the Stack's lit drawing, a screen and a half before it); the hero film gets its source on the first scroll intent or 5 s after load.
- **No work for what isn't on screen.** rAF loops run only while their section is near the screen (IntersectionObserver), the header's sleeps at rest, icons get their geometry when they come close.
- **Precompute, don't compute at load.** The Stack's outlines come from `scripts/stack-edges.ts` (`npx tsx scripts/stack-edges.ts` after changing `src/components/v7/stack/geometry.ts`).
- **One refresh.** Call `requestRefresh()` (`src/lib/motion/scroll.ts`) instead of `ScrollTrigger.refresh()`; split long boots with `yieldToMain()` (`src/lib/motion/yield.ts`).
- **Measure reads, then writes.** Read every size first and write after; a read after a write forces a layout of the whole page.
- **Images:** give big pictures a smaller version and a `srcset` (the hero still, the Go deeper covers' `-960.webp`).
- **Imports are bundled even when unused.** A component imported as a default or fallback ships to the browser even if it never renders.

## Big media

Large files (films, big images) go to the media bucket, not to the repo.

**Production.** `/cms/<path>` (`src/app/(cms)/cms/[...path]/route.ts`) redirects to a presigned bucket URL. That URL serves byte ranges, so a film can still be scrubbed with the scroll.

**Development.** Put the same file in `public/cms/<path>`; `public/cms/` is gitignored. Ask for the file, or download it from production.

**Uploading.**
- Upload with the S3 client and the service's `BUCKET`, `ENDPOINT`, `REGION`, `ACCESS_KEY_ID` and `SECRET_ACCESS_KEY` from Railway. Never paste these into code or chat.
- Use a new file name for each version (`-v2`, `-v3` …): bucket files are cached as immutable.
- Scrubbed films: H.264, a keyframe every 8 frames, no B-frames, `+faststart`. The G1 film: 1920×1080, CRF 27, `-tune film`, 4.2 MB.

## Develop

```bash
npm install                 # also generates the Prisma client
docker compose up -d        # local Postgres for the CMS on 127.0.0.1:5433 (see docker-compose.yml)
cp .env.example .env        # then fill DATABASE_URL, AUTH_SECRET …
npm run db:migrate
npx next dev -p 3300        # the port the capture script reads by default (npm run dev uses 3000)
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`; `npm run check` runs lint, typecheck and a production build.

Dev notes:
- If a CSS change doesn't show, stop the dev server and delete `.next/dev`; the Tailwind loader caches CSS there.
- A browser extension that adds attributes to `<body>` is ignored (`suppressHydrationWarning` on the site's body).

## Deploy

- Railway builds the `Dockerfile` (`railway.json`) on every push to `main`. Before the new version starts, `npm run db:deploy` runs the CMS migrations.
- `main` is protected by the ruleset `main-solo-owner`: only the repo's owner can update it.
- Everyone else works on a branch and opens a pull request. Lawrence's branch is `Lawrence001`.
- Backups of `main` are kept as branches named `backup-YYYY-MM-DD`.
- **Search engines (launch switch).** Until launch nothing is indexed, on any host: meta robots `noindex` (site layout), the `X-Robots-Tag` header (`next.config.ts`) and `robots.txt` `Disallow: /`. Set `SITE_INDEXABLE=true` and `SITE_ORIGIN=https://near.org` on the launch service (Railway redeploys on a variable change) and the final pages become indexable: meta robots `index`, canonical URLs and Open Graph on `SITE_ORIGIN`, `robots.txt` with the sitemap, and `/sitemap.xml` with the final pages (`index/pages.ts`) and every live public post. The explorations (`/extra`, `/index`, `/post-a…d`, `/post-v`, `/analytics-*`, `/community-*`, `/history-*`, `/economics-*`, `/solutions-*`, `/research-*`, `/brand-*`, `/home-v7…v9`), the CMS and the API stay out. Both live in `src/lib/site.ts`. The default share picture is `src/app/(site)/opengraph-image.jpg`.

## Working with Claude

Claude Code reads `CLAUDE.md` (which points here and to `AGENTS.md`). Before changing pages:
- Read "Pages and versions" above.
- Put new versions at their own address; a version replaces the final page only once it is chosen.
- Keep this README's tables up to date.
