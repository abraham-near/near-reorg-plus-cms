import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { FINAL_PAGES } from "@/lib/final-pages";
import { getLivePosts } from "@/lib/blog/posts";
import { indexable, NEVER_INDEXED, siteOrigin } from "@/lib/site";

// The sitemap: the final pages (src/lib/final-pages.ts) and every live public blog post, dated by its last edit. Built on request: the CMS's
// database is not reachable at build. Empty until launch (SITE_INDEXABLE, src/lib/site.ts), like robots.txt.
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
    posts = (await getLivePosts()).map((p) => ({ url: at(`/blog/${p.slug}`), lastModified: p.updatedAt ?? p.publishedAt, changeFrequency: "monthly", priority: 0.6 }));
  } catch (e) { console.error("[sitemap] posts", e); }   /* the pages still go out */
  return [...pages, ...posts];
}
