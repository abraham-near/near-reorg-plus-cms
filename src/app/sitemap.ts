import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { FINAL_PAGES } from "@/lib/final-pages";
import { getLivePosts, getSitemapMedia } from "@/lib/blog/posts";
import { mediaEntry } from "@/lib/blog/sitemap-media";
import { indexable, NEVER_INDEXED, siteOrigin } from "@/lib/site";

// The sitemap: the final pages (src/lib/final-pages.ts) and every live public blog post, dated by its last edit, with the post's pictures
// (cover and body) and a video post's video, so image and video search find them. Built on request: the CMS's database is not reachable at
// build. Empty until launch (SITE_INDEXABLE, src/lib/site.ts), like robots.txt.
const LEGAL = FINAL_PAGES.filter((f) => f.legal).map((f) => f.href);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  if (!indexable()) return [];
  const at = (path: string) => new URL(path, siteOrigin()).href;
  const listed = FINAL_PAGES.map((f) => f.href).filter((href) => !NEVER_INDEXED.some((n) => href.startsWith(n)));
  const pages: MetadataRoute.Sitemap = listed.map((href) => ({
    url: at(href), changeFrequency: href === "/blog" ? "daily" : LEGAL.includes(href) ? "yearly" : "weekly", priority: href === "/" ? 1 : LEGAL.includes(href) ? 0.3 : 0.8,
  }));
  let posts: MetadataRoute.Sitemap = [];
  try {
    const [live, media] = await Promise.all([getLivePosts(), getSitemapMedia().catch((e) => { console.error("[sitemap] media", e); return []; })]);
    const bySlug = new Map(media.map((m) => [m.slug, m]));
    posts = live.map((p) => ({ url: at(`/blog/${p.slug}`), lastModified: p.updatedAt ?? p.publishedAt, changeFrequency: "monthly", priority: 0.6, ...mediaEntry(bySlug.get(p.slug), at) }));
  } catch (e) { console.error("[sitemap] posts", e); }   /* the pages still go out */
  return [...pages, ...posts];
}
