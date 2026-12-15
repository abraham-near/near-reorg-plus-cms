// The site's final pages, each at its own address: the sitemap's pages (app/sitemap.ts) and the pages `npm run check:grid` checks (scripts/check-grid.mjs,
// which reads the href: lines below). Was /index's card list until /index and /extra were removed (Dec 15, 2026). A blog post is not listed here:
// the sitemap adds every live post from the CMS.
export type FinalPage = { href: string; name: string; legal?: boolean };

export const FINAL_PAGES: FinalPage[] = [
  { href: "/", name: "Homepage" },
  { href: "/protocol", name: "Protocol" },
  { href: "/chain-abstraction", name: "Chain Abstraction" },
  { href: "/quantum-security", name: "Quantum Security" },
  { href: "/solutions", name: "Solutions" },
  { href: "/research", name: "Research" },
  { href: "/analytics", name: "Analytics" },
  { href: "/economics", name: "Economics" },
  { href: "/history", name: "History" },
  { href: "/near-foundation", name: "NEAR Foundation" },
  { href: "/community", name: "Community" },
  { href: "/brand", name: "Brand" },
  { href: "/blog", name: "Blog" },
  { href: "/contact", name: "Contact" },
  { href: "/terms", name: "Terms of Use", legal: true },
  { href: "/privacy", name: "Privacy Policy", legal: true },
  { href: "/cookies", name: "Cookie Policy", legal: true },
];
