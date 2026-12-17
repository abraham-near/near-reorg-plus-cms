import type { NextConfig } from "next";
import { MOVED_POSTS } from "./src/cms/lib/posts/removed";
import { cspHeaders } from "./src/lib/csp";

const nextConfig: NextConfig = {
  // Railway runs the standalone server (Dockerfile: server.js and only the node_modules it uses, not the whole project), so the image is small
  // and deploys upload and start fast. Locally `next dev` and `next build` are unchanged.
  output: "standalone",
  cacheComponents: true,
  devIndicators: false,
  partialPrefetching: true,
  // app/global-not-found.tsx: one 404 (the site's, /404-a's design) for URLs no route matches. Needed because (site) and (cms) are separate root layouts.
  experimental: { globalNotFound: true },
  // A confidential work in progress: until launch every response asks search engines not to index it (with app/robots.ts and the site layout's meta
  // robots). At launch (SITE_INDEXABLE=true, src/lib/site.ts) only the explorations, the CMS and the API keep the header (src/lib/site.ts NEVER_INDEXED).
  // Security headers for the site's routes; /admin and /api/admin get theirs from src/proxy.ts, which stays the only source there. A
  // Content-Security-Policy for frames and media only (src/lib/csp.ts), reporting until CSP_ENFORCE=true. X-Frame-Options only stops other
  // sites framing ours.
  async headers() {
    const CMS_NOT_MEDIA = "/cms/:path((?!.*\\.(?:jpe?g|png|webp|avif|gif|mp4|webm)$).*)";
    const security = {
      source: "/:path((?!admin(?:/|$)|api/admin(?:/|$)).*)",
      headers: [
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ...cspHeaders(),
      ],
    };
    // the files in public/ (films, pictures, icons): Next serves them with max-age=0, so every page view re-asked for each one and every deploy (a new
    // ETag) sent the films again in full. A day fresh, then a week served from cache while it refreshes. Not /_next (hashed, immutable already),
    // nor /cms (the CMS's media route sets its own), the API or the admin. A file whose content changes gets a new name (-v2, -v03…), as the
    // repo already does, so nobody keeps an old one for a day.
    const media = {
      source: "/:path((?!_next/|cms/|api/|admin(?:/|$)).*\\.(?:mp4|webm|webp|avif|png|jpe?g|gif|svg|ico|woff2?|json|bin))",
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
    };
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }];
    if (process.env.SITE_INDEXABLE !== "true") return [security, media, { source: "/:path*", headers: noindex }];
    // /cms: the blog's pictures and videos may be indexed (image and video search, the sitemap lists them); anything else there keeps noindex
    return [security, media, ...["/admin/:path*", "/api/:path*", CMS_NOT_MEDIA, "/r/:path*", "/extra", "/extra/:path*", "/design-system", "/design-system/:path*", "/index", "/home-v:n", "/post-:v(a|b|c|d|v)", "/blog-index-:v", "/analytics-:v", "/community-:v", "/history-:v", "/economics-:v", "/solutions-:v", "/research-:v", "/brand-:v", "/foundation-:v"]
      .map((source) => ({ source, headers: noindex }))];
  },
  // Old addresses of pages that moved: Foundation E is the Foundation page now (/near-foundation; versions A–D and F were removed), the blog's directions A–L were removed (J is /blog), and so were homes v1–v6 (v7 is "/") and the first Analytics C; History was /about (A and B are /history-a, -b). Since Nov 19, 2026 the menu's Analytics, Economics, History, Community, Solutions and Research are the X versions at the plain addresses (/<page>-x leads there); the versions they replaced are back at their letters (Analytics C /analytics-c, Economics A /economics-a, History C /history-c, Community B /community-b)
  async redirects() {
    return [
      { source: "/foundation", destination: "/near-foundation", permanent: true },
      { source: "/foundation-:v([a-f])", destination: "/near-foundation", permanent: true },
      { source: "/blog-:v([a-l])", destination: "/blog", permanent: true },
      { source: "/about", destination: "/history", permanent: true },
      { source: "/about-c", destination: "/history-c", permanent: true },
      { source: "/about-:v(a|b)", destination: "/history-:v", permanent: true },
      // the MVP versions X are the menu's pages now, at the plain addresses; their -x addresses still lead to them (not permanent: still exploring)
      { source: "/:page(analytics|community|history|economics|solutions|research)-x", destination: "/:page", permanent: false },
      // Dec 15 2026 (D505): the iso hub hero (D) is /solutions; the previous page is a version again at /solutions-x
      { source: "/solutions-d", destination: "/solutions", permanent: false },
      { source: "/home-v:v([1-6])", destination: "/", permanent: true },
      { source: "/home-v13", destination: "/", permanent: false },
      // the explorations removed on Dec 15, 2026 (the versions nobody links to; branch backup/2026-12-15-pre-cleanup keeps them): each old address
      // leads to the page it was a version of
      { source: "/home-v:v(7|8|9|10|11|12)", destination: "/", permanent: false },
      { source: "/:page(analytics|brand|chain-abstraction|community|economics|history|protocol|research|solutions)-:v([a-e])", destination: "/:page", permanent: false },   // also Chain Abstraction's -c (the Linear hero) and -d (the isometric System), the page since Dec 15, 2026
      { source: "/blog-index-:v([a-d])", destination: "/blog", permanent: false },
      { source: "/hero-:v([a-h])", destination: "/", permanent: false },
      // the internal catalogs removed the same day (/extra, its buttons inventory, /index) lead home; the design system keeps only its proposal
      { source: "/extra", destination: "/", permanent: false },
      { source: "/extra/:path*", destination: "/", permanent: false },
      { source: "/index", destination: "/", permanent: false },
      { source: "/design-system", destination: "/design-system/proposed", permanent: false },
      { source: "/design-system/:page(compare|components)", destination: "/design-system/proposed", permanent: false },
      { source: "/post-:v(a|b|c|d|v)", destination: "/blog", permanent: false },
      { source: "/foundation-art/:path*", destination: "/near-foundation", permanent: false },
      { source: "/solutions-d/:path*", destination: "/solutions", permanent: false },   // home v13, the pullback, is the homepage since Dec 15, 2026 (D504); ?water= passes through
      { source: "/home-v:v([1-6])/:path*", destination: "/", permanent: true },
      // posts removed in the rebuild that have a close equivalent: one 301 straight to it, also from the old .html address (the rest answer
      // 410 in src/proxy.ts; the list is src/cms/lib/posts/removed.ts). Before the .html rule below, so that address is a single hop too.
      ...Object.entries(MOVED_POSTS).flatMap(([from, to]) => [`/blog/${from}`, `/blog/${from}.html`]
        .map((source) => ({ source, destination: `/blog/${to}`, statusCode: 301 as const }))),
      // the previous CMS's post addresses (near.org/blog/<slug>.html), still linked from around the web
      { source: "/blog/:slug([^/.]+)\\.html", destination: "/blog/:slug", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        // Tailwind for global CSS only: CSS Modules (*.module.css) keep their scoped class names.
        condition: { all: [{ not: "foreign" }, { not: { path: /\.module\.css$/ } }] },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
