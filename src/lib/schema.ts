// The site's structured data (JSON-LD, schema.org): what search engines and AI answer engines read to know who publishes the site and what a page is.
// Nothing here is shown on the page; every value comes from copy, metadata or data the site already has (Dec 9).
//   organization + website: every page of the site (app/(site)/layout.tsx), each with an @id the others point to
//   blogPosting + breadcrumbs: each blog post (app/(site)/blog/[slug]/page.tsx)
//   blogIndex: /blog, the posts it lists
import { siteOrigin } from "./site";
import { SOCIAL } from "./social";

const at = (path: string) => new URL(path, siteOrigin()).href;
const ORG_ID = () => at("/#organization");
const SITE_ID = () => at("/#website");

/** the site's description (the layout's default meta description) */
export const SITE_DESCRIPTION = "NEAR is open infrastructure for the agent economy: one account across every chain, private AI you can verify, and money that moves at machine speed.";

/** the organization as an article names it: its @id, plus the name and address Google's article checks read without following the @id */
const orgRef = () => ({ "@type": "Organization", "@id": ORG_ID(), name: "NEAR", url: at("/") });

export function organization() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID(),
    name: "NEAR",
    alternateName: ["NEAR Protocol", "NEAR Foundation"],
    url: at("/"),
    logo: { "@type": "ImageObject", url: at("/brand/icon_tile-512.png"), width: 512, height: 512 },
    description: SITE_DESCRIPTION,
    sameAs: SOCIAL.map(([, u]) => u),
  };
}

export function website() {
  return { "@context": "https://schema.org", "@type": "WebSite", "@id": SITE_ID(), name: "NEAR", url: at("/"), inLanguage: "en", publisher: { "@id": ORG_ID() } };
}

type PostLd = {
  slug: string; title: string; description?: string | null; image?: string | null; publishedAt: string; updatedAt?: string;
  category?: string | null; tags?: string[]; video?: boolean;
};

export function blogPosting(p: PostLd) {
  const url = at(`/blog/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: url,
    url,
    headline: p.title,
    ...(p.description ? { description: p.description } : {}),
    ...(p.image ? { image: [at(p.image)] } : {}),
    datePublished: p.publishedAt,
    dateModified: p.updatedAt ?? p.publishedAt,
    author: orgRef(),
    publisher: { ...orgRef(), logo: { "@type": "ImageObject", url: at("/brand/icon_tile-512.png"), width: 512, height: 512 } },
    isPartOf: { "@id": SITE_ID() },
    inLanguage: "en",
    ...(p.category ? { articleSection: p.category } : {}),
    ...(p.tags?.length ? { keywords: p.tags.join(", ") } : {}),
  };
}

/** Home › Blog › the post (the page's own names: the blog's title is "Blog") */
export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: at(it.path) })),
  };
}

export function blogIndex(posts: { url: string; title: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": at("/blog#page"),
    url: at("/blog"),
    name: "Blog",
    isPartOf: { "@id": SITE_ID() },
    publisher: { "@id": ORG_ID() },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: posts.slice(0, 50).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: at(p.url), name: p.title })),
    },
  };
}

/** a JSON-LD block as a script's text: "<" escaped so a title can never close the tag */
export const ldText = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");
