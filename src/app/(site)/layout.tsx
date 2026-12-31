import type { Metadata } from "next";
import { fontVariables } from "@/styles/fonts";
import { InlineScript } from "@/components/InlineScript";
import { VERSION_HEAD } from "@/components/shared/version";
import { ReviewWidget } from "@/components/review/ReviewWidget";
import { FigureAudit } from "@/components/figures/FigureAudit";
import { indexable, OG_IMAGE, siteOrigin } from "@/lib/site";
import { ldText, organization, SITE_DESCRIPTION, website } from "@/lib/schema";
import "../globals.css";
import "@/styles/section-gap.css";
import "@/styles/view-transitions.css";
import "@/styles/type-audit.css";

// when this page arrives through a page transition (styles/view-transitions.css), window.__vtDone (a promise, settled when it ends): the motion hook
// holds the page's intros, and the sections below the first screen, until then. A page prerendered by SPECULATION (below) loads and mounts unseen, before
// anyone clicks: its __vtDone is set at once and stays pending until the page is shown (`pagereveal` on activation) and its transition has ended, so every
// intro, the isometrics and the header's first frames wait for the visitor, exactly as on a page loaded on the click.
// the typography audit's switch (styles/type-audit.css): ?audit=off shows the site as it was, ?audit=on brings the fixes back; the choice holds
// for the visit (sessionStorage), so the reviewers can walk the pages in either state
const AUDIT_HEAD = "(function(){try{var q=new URLSearchParams(location.search).get('audit'),s=sessionStorage;if(q)s.setItem('audit',q);"
  + "if(s.getItem('audit')==='off')document.documentElement.setAttribute('data-audit','off')}catch(e){}})();";

const VT_HEAD = "(function(){var w=window,on=function(f){addEventListener('pagereveal',f,{once:true})},end=function(e){return e.viewTransition?e.viewTransition.finished.catch(function(){}):Promise.resolve()};"
  + "if(document.prerendering){w.__vtDone=new Promise(function(r){on(function(e){end(e).then(r)})})}"
  + "else on(function(e){if(e.viewTransition)w.__vtDone=end(e)})})();";

// Speculation Rules (Chrome / Edge; other browsers ignore it and navigate as before): a link to another of the site's pages is prerendered when the
// pointer rests on it (~200 ms) or presses it, so by the click the next page has its HTML, CSS, fonts and JS loaded and React mounted, and the page
// transition starts at once over a page that is ready (measured Dec 3 in production: ~190 ms frozen after the click, 13–15 stylesheets, the page mounting
// under the rising curtain). The CMS, the API and review links are never speculated, nor links that leave the site or open elsewhere.
// Opening a menu is intent too: the moment a header panel (desktop) or the map (phones, where there is no hover) opens, every page it lists is
// prefetched (its HTML only: no render, no media), so the click lands on a page already on its way; the hover then prerenders as before. Chrome
// re-evaluates the selector as the menu opens and closes. Not on page load: the 13 pages' HTML on every view would cost more than it saves.
const MENU_OPEN = ".nv-panel.is-on a, .nv-map.is-open a";
const SPECULATION = JSON.stringify({
  prefetch: [{
    where: { and: [
      { href_matches: "/*" },
      { selector_matches: MENU_OPEN },
      { not: { href_matches: ["/admin", "/admin/*", "/api/*", "/cms/*", "/r/*"] } },
      { not: { selector_matches: "[target], [download], [rel~=nofollow], [data-no-prerender]" } },
    ] },
    eagerness: "eager",
  }],
  prerender: [{
    where: { and: [
      { href_matches: "/*" },
      { not: { href_matches: ["/admin", "/admin/*", "/api/*", "/cms/*", "/r/*"] } },
      { not: { selector_matches: "[target], [download], [rel~=nofollow], [data-no-prerender]" } },
    ] },
    eagerness: "moderate",
  }],
});

// every link that leaves the site opens in a new tab: the moment a pointer presses it or focus reaches it (before its click), an http(s) link to another
// host gets target="_blank" and rel="noopener noreferrer". Set lazily rather than in the markup, so it covers every section (v1/v7's included) and never
// touches hydration; a link that already names a target keeps it.
const EXTERNAL_HEAD = "(function(){function f(e){var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a||a.hasAttribute('target'))return;"
  + "var u;try{u=new URL(a.href,location.href)}catch(_){return}if(!/^https?:$/.test(u.protocol)||u.hostname===location.hostname)return;"
  + "a.setAttribute('target','_blank');var r=(a.getAttribute('rel')||'').split(/\\s+/);['noopener','noreferrer'].forEach(function(k){if(r.indexOf(k)<0)r.push(k)});"
  + "a.setAttribute('rel',r.join(' ').trim())}['pointerdown','focusin','click'].forEach(function(t){document.addEventListener(t,f,true)})})();";

export const metadata: Metadata = {
  title: { default: "NEAR: Own your world", template: "%s · NEAR" },
  description: SITE_DESCRIPTION,
  icons: { icon: "/brand/icon.svg" },
  metadataBase: siteOrigin(),
  // not indexed until launch (SITE_INDEXABLE, src/lib/site.ts); the explorations set their own noindex in next.config.ts headers()
  robots: indexable() ? { index: true, follow: true } : { index: false, follow: false },
  // shared by every page that has no card of its own (the picture: ./opengraph-image.jpg); a blog post brings its own
  openGraph: { type: "website", siteName: "NEAR", locale: "en_US" },
  twitter: { card: "summary_large_image", site: "@NEARProtocol", images: [OG_IMAGE] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-js is set before first paint, so motion layouts never flash their static fallback (and no-JS stays static).
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <InlineScript html="document.documentElement.setAttribute('data-js','')" />
        <InlineScript html={AUDIT_HEAD} />
        {/* data-version (v1 | v2): which homepage direction the shared pieces render in (styles/versions.css). The homes fix their own. */}
        <InlineScript html={VERSION_HEAD} />
        {/* window.__vtDone, when this page arrives through a page transition */}
        <InlineScript html={VT_HEAD} />
        {/* links to other sites open in a new tab */}
        <InlineScript html={EXTERNAL_HEAD} />
        {/* the next page is prerendered while the pointer rests on its link */}
        <script type="speculationrules" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SPECULATION }} />
      </head>
      {/* suppressHydrationWarning: browser extensions set attributes on <body> before React loads (contenteditable="false" seen on /); it covers
          the body's own attributes only, not its children */}
      <body suppressHydrationWarning>
        {/* structured data: who publishes the site (src/lib/schema.ts); not shown */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldText([organization(), website()]) }} />
        {children}
        {/* the comments widget, only for whoever opened a review link (Comments in the CMS); nothing for everyone else */}
        <ReviewWidget />
        <FigureAudit />{/* TEMPORARY: ?figures=on, docs/figure-audit.md */}
      </body>
    </html>
  );
}
