# SEO + GEO audit and the near.org redirect map — Dec 11, 2026

An audit of the site for search engines (SEO) and AI answer engines (GEO), and the map of every current near.org address to its place on the new
site. **Documentation only: nothing here is implemented yet.** Items marked **CONFIRM** wait on a decision before they are built.

- Method: the `seo-geo-optimizer` skill's checklists and its read-only `audit.sh`, run against production (Railway, `main` at the time), plus a
  no-JS read of every final page's raw HTML (the user agent was GPTBot's) and a read of the code.
- Until launch every page is noindex on purpose (D74: meta robots, `X-Robots-Tag`, `robots.txt` `Disallow: /`, one switch: `SITE_INDEXABLE`,
  `src/lib/site.ts`). The audit judges readiness for the day that switch is turned on.
- The redirect map in full, one row per address: [`near-org-redirect-map.csv`](near-org-redirect-map.csv).

## 1. Already in place

| Area | Evidence |
|---|---|
| Launch switch for indexing | Meta robots, `X-Robots-Tag`, `robots.txt`; all read `SITE_INDEXABLE` |
| `robots.txt` and `sitemap.xml` | `src/app/robots.ts`, `src/app/sitemap.ts`: final pages and live posts; CMS, API and explorations stay out |
| Metadata on every final page | Title, description, relative canonical, Open Graph on all 17 |
| Server-rendered content | 450–12,000 words per page in the raw HTML (AI crawlers do not run JS) |
| Post metadata in `<head>` | Checked with GPTBot's user agent on a post: not streamed into `<body>` |
| One `<h1>`, `lang="en"`, viewport | All 17 final pages |
| Image `alt` | 0 images without `alt` on the pages checked |
| Real 404 and 410 | Unknown URL and unknown post: 404 (`src/proxy.ts`); removed post: 410 |
| Redirects | Old blog `.html` addresses, Foundation, About, homes v1–v6 (`next.config.ts`) |
| Clean canonicals | `?layout=` and `?q=` canonicalize to the plain URL |
| HTTPS, HSTS, http→https 301, gzip | Production headers |
| Bot access | Googlebot, Bingbot, OAI-SearchBot, GPTBot, ChatGPT-User, Claude-SearchBot, ClaudeBot, Claude-User and PerplexityBot all get 200 |
| HTML size | 114–283 KB (Google reads the first 2 MB) |

On the branch `fix/seo-technical` (not merged when this was written): JSON-LD Organization + WebSite (`src/lib/schema.ts`), BlogPosting +
BreadcrumbList on posts, CollectionPage on `/blog`, `og:image` / `twitter:image` on every page (`OG_IMAGE`), RSS `/feed.xml`, `favicon.ico`,
`apple-touch-icon.png`, the legal pages, Brand and the Stack pages in the sitemap, and the posts' `lastmod` from their last edit.

## 2. Missing or wrong

| Priority | Finding | Evidence | Proposed fix |
|---|---|---|---|
| **P0** | Canonical and `og:url` are `http://localhost:3000` on the prerendered pages | Production: `/near-foundation`, `/economics`, `/history`, `/community`, `/research`, `/contact`, `/brand`, `/privacy`, `/cookies`, `/terms`. Dynamic pages are right. With `fix/seo-technical`, the JSON-LD `@id`s and `og:image` would be too | `SITE_ORIGIN` is not set at **build** time; set it as a build variable on Railway, and fail the production build if the origin is localhost |
| **P1** | `/blog` links only ~10 posts in its HTML | 10 `<a href="/blog/…">`; the other ~350 are in the JS payload (Show more is React state) | Real paginated URLs (`/blog?page=2`) behind Show more, same design |
| **P1** | Footer links `/official-rules` (404) on every page | `src/components/v3/footer/Footer.tsx` | See the redirect map (§3): 410 and drop the link, or bring the page back |
| **P1** | `/protocol-*` and `/hero-*` would lose noindex at launch | Missing from the launch list in `next.config.ts` `headers()`; only `robots.txt` covers them | Add them; derive that list from `NEVER_INDEXED` |
| **P2** | `robots.txt` blocks pages that carry noindex, and addresses that redirect | Explorations, `/foundation`, `/home-v*`, `/*-x` | Let them be crawled: the noindex and the 301 do the work |
| **P2** | Long descriptions | `/economics` 262 chars, `/research` 225, `/history` 187 (aim ~120–160) | Copy: propose shorter ones |
| **P2** | Generic titles | "Analytics · NEAR", "History · NEAR", "Research · NEAR" | Copy: propose descriptive ones |
| **P2** | Video posts have no `VideoObject` | `src/lib/schema.ts` takes `video` but does not use it | Done on the branch `feat/video-transcripts` (Dec 14): `videoObject()` on every video post, with its length and transcript; the transcript also shows as a closed line under the video |
| **P2** | BreadcrumbList on posts only | | Add to the final pages |
| **P2** | AI training policy not decided | At launch `robots.txt` allows every bot, training bots included | Decide (near.org today allows them all explicitly) |
| **P3** | Brotli | gzip only | Railway / CDN |
| **P3** | `llms.txt` | near.org has one today, the new site does not (404) | Serve one (see §3, Markdown copies) |
| **P3** | IndexNow | | Ping on publish from the CMS |
| **P3** | `sameAs` to Wikipedia / Wikidata | `src/lib/social.ts` lists social accounts only | Add (near.org's `llms.txt` links the Wikipedia article) |

## 3. Redirect map: near.org → the new site

### Sources

1. **near.org's sitemap**: 930 addresses (905 posts, 22 pages, 3 collections).
2. **The Wayback Machine** (CDX, since 2023): ~2,100 more unique paths: old slugs, tags, pages, the BOS gateway (`/near/widget/…`,
   `<account>.near/…`), `/zh` `/ru` `/vi` `/ko`, `/press-releases`, `/coverages`, `/papers/…`, plus many malformed links.
3. **Web search**: the old WordPress pages (`/papers/…`, `/learn`, `/downloads/Nightshade.pdf`) live on `pages.near.org`, which today sends
   everything to `docs.near.org` (307). They are not this site's concern.
4. **near.org's `llms.txt`**: every page and post also has a Markdown copy at the same address plus `.md` (`/index.md` for the home, `/blog.md`).

Each address was requested from near.org and from the new site (production) and the answers compared.

### Result

| Group | Addresses | near.org today | New site today | Action | Done |
|---|---|---|---|---|---|
| Posts that stay | 356 (+4 live posts missing from the old sitemap) | 200 | 200 | Keep, same slug | yes |
| Removed posts | 288 | 200 | 410 | 410 (`src/cms/lib/posts/removed.ts`, from the Dec 4 removal list) | yes |
| Moved post | 1 | 200 | 301 | 301 to `phase-2-of-near-sharding-launches` | yes |
| `/blog/<slug>.html` | 100 | 308 | 308 | Existing rule | yes |
| **Pages with no page of the same address** | **17** | 200 | **404** | 301 / 410, table below | **no** |
| **`/blog/category/*`** | **260** | 200 | **404** | 301 → `/blog` (the new blog has no category addresses) | **no** |
| **`/collection/*`** (Blockchain for AI, NEAR Intents, Women of NEAR) | **3** | 200 | **404** | 301 → `/blog` | **no** |
| **`.md` copies** | **~930** | 200 | **404** | A removed post's → 410; every other → 301 to the HTML page's final destination | **no** |
| `/llms.txt` | 1 | 200 | 404 | Serve a new one (P3) | no |
| Legacy (BOS widgets, languages, press releases, coverages, tags, `/blog/page/N`, truncated links…) | ~1,140 | **404 already** | 404 | Leave: no regression | — |

**So, at launch, the addresses that work today and would break are the 17 pages, the 263 listing addresses and the `.md` copies.** The posts are covered.

### The 17 pages

Where the new header menu already sends a product elsewhere, the redirect follows the menu (`src/components/v3/header/links.ts`).

| Old address | Destination | Note |
|---|---|---|
| `/blockchain` | `/protocol` | |
| `/agentic-payments` | `/protocol` | **CONFIRM**: the new page that covers x402 |
| `/ai` | `https://near.ai` | menu: NEAR AI |
| `/intents` | `https://intents.near.org` | menu: Intents |
| `/developer-hub` | `https://docs.near.org/` | menu: Docs |
| `/funding` | `https://houseofstake.org/` | the old page is about House of Stake; menu: Governance |
| `/roadmap` | `https://roadmap.near.org/` | menu: Roadmap |
| `/roadmap-history` | `/history` | |
| `/near-white-paper` | `/research` | menu: Research, "White paper and protocol work" |
| `/papers` | `/research` | |
| `/research-analytics` | `/analytics` | |
| `/ecosystem` | `/community` | |
| `/founder-hub` | `/community` | **CONFIRM**: or `/near-foundation` |
| `/contact-us` | `/contact` | |
| `/cookie-policy` | `/cookies` | |
| `/terms-of-use` | `/terms` | |
| `/official-rules` | **410** | **CONFIRM with Legal**: the rules of an ended 2025 promotion ("Fork that" KOL Stunt Box). Drop the footer link |

### Rules for building it

- **301 where there is a real equivalent** (Next's `permanent: true` sends 308; Google treats 301 and 308 alike). **410 where there is none.**
  Never send a dead address to the homepage: Google reads that as a soft 404.
- **One hop**: each old address goes straight to its final destination (`/papers.md` → `/research`, not via `/papers`; a moved post's `.md`
  straight to the new post).
- A 301 to another domain (near.ai, docs, intents, roadmap, House of Stake) hands that address's ranking to that domain. Keeping it on near.org
  would need an internal destination instead.
- Where: page and listing redirects in `next.config.ts` `redirects()`; 410s next to the removed posts' in `src/proxy.ts` (its `matcher` would need the
  new paths).
- Check after building: request every row of the CSV against a preview and compare with `action` / `destination`.

### Decisions before building

1. **www or apex.** near.org's canonical today is `https://www.near.org` (the sitemap, every page); `near.org` answers 200 without redirecting.
   The new site plans `SITE_ORIGIN=https://near.org`. Recommendation: stay on **www** so the host does not change in the same move as the site.
   Either way the other host must 301 to it.
2. The two **CONFIRM** destinations and `/official-rules`.
3. **`.md` copies**: redirect them as above, or have the new site serve Markdown copies too.
4. **Backlinks**: no Ahrefs / Search Console data was available. If a legacy address that is already a 404 (for example
   `/papers/the-official-near-white-paper`, `/about/brand`, `/use-cases/*`) has many inbound links, it is worth a 301 too.

### Owner's checklist at launch

- `SITE_INDEXABLE=true` and `SITE_ORIGIN` (the chosen host) on Railway, available at build.
- Search Console and Bing Webmaster Tools: verify, submit the sitemap, watch Page indexing for 404s from the old addresses.
- Field Core Web Vitals (PageSpeed Insights) once the site is indexable.
