import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { FINALS } from "./(site)/index/pages";
import { getLivePosts } from "@/lib/blog/posts";
import { indexable, NEVER_INDEXED, siteOrigin } from "@/lib/site";

// The sitemap: the final pages (/index's list, the ones with an address of their own, less the older homepage at /home-v7), the final pages /index
// does not list (the Stack's two others, Brand, the legal pages) and every live public blog post, dated by its last edit. Built on request: the CMS's
// database is not reachable at build. Empty until launch (SITE_INDEXABLE, src/lib/site.ts), like robots.txt.
const LEGAL = ["/privacy", "/cookies", "/terms"];
/** final pages with an address of their own that /index does not list as cards (Dec 9: they were missing from the sitemap) */
const MORE = ["/chain-abstraction", "/quantum-security", "/brand", ...LEGAL];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  if (!indexable()) return [];
  const at = (path: string) => new URL(path, siteOrigin()).href;
  const listed = FINALS.filter((f) => !f.path && !NEVER_INDEXED.some((n) => f.href.startsWith(n))).map((f) => f.href);
  const pages: MetadataRoute.Sitemap = [...new Set([...listed, ...MORE])].map((href) => ({
    url: at(href), changeFrequency: href === "/blog" ? "daily" : LEGAL.includes(href) ? "yearly" : "weekly", priority: href === "/" ? 1 : LEGAL.includes(href) ? 0.3 : 0.8,
  }));
  let posts: MetadataRoute.Sitemap = [];
  try {
    posts = (await getLivePosts()).map((p) => ({ url: at(`/blog/${p.slug}`), lastModified: p.updatedAt ?? p.publishedAt, changeFrequency: "monthly", priority: 0.6 }));
  } catch (e) { console.error("[sitemap] posts", e); }   /* the pages still go out */
  return [...pages, ...posts];
}
