// The site's structured data (JSON-LD, schema.org): what search engines and AI answer engines read to know who publishes the site and what a page is.
// Nothing here is shown on the page; every value comes from copy, metadata or data the site already has (Dec 9).
//   organization + website: every page of the site (app/(site)/layout.tsx), each with an @id the others point to
//   blogPosting + breadcrumbs: each blog post (app/(site)/blog/[slug]/page.tsx); a video post adds videoObject, which the BlogPosting points to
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
  category?: string | null; tags?: string[];
  /** a video post: the BlogPosting points to the page's VideoObject (videoObject) */
  video?: boolean;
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
    ...(p.video ? { video: { "@id": `${url}#video` } } : {}),
  };
}

/** seconds → an ISO 8601 duration ("PT1M32S"), as VideoObject.duration wants it */
export const isoDuration = (seconds: number) => {
  const s = Math.round(seconds), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${r || s === 0 ? `${r}S` : ""}`;
};

type VideoLd = {
  slug: string; title: string; description?: string | null; thumbnail: string; publishedAt: string;
  /** an uploaded file (site path) is the video itself; a YouTube/Vimeo player is its embed */
  video: { kind: "file" | "embed"; src: string };
  /** seconds, when known */
  duration?: number | null;
  /** the transcript's paragraphs (also on the page, under the video) */
  transcript?: string[];
};

/** a video post's video, for Google's video results (name, thumbnail, date and the video's URL are what it requires) */
export function videoObject(p: VideoLd) {
  const url = at(`/blog/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    "@id": `${url}#video`,
    name: p.title,
    description: p.description || p.title,
    thumbnailUrl: [at(p.thumbnail)],
    uploadDate: p.publishedAt,
    ...(p.video.kind === "file" ? { contentUrl: at(p.video.src) } : { embedUrl: p.video.src }),
    ...(p.duration ? { duration: isoDuration(p.duration) } : {}),
    ...(p.transcript?.length ? { transcript: p.transcript.join("\n\n") } : {}),
    url,
    mainEntityOfPage: url,
    publisher: orgRef(),
    inLanguage: "en",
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
