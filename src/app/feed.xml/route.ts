import { connection } from "next/server";
import { getLivePosts } from "@/lib/blog/posts";
import { indexable, siteOrigin } from "@/lib/site";

// The blog's RSS feed (/feed.xml): the newest live public posts, for feed readers, aggregators and the AI tools that discover new pages through feeds.
// Announced in the head of /blog and of each post (alternates.types). Like the sitemap, nothing until launch (SITE_INDEXABLE, src/lib/site.ts): a 404.
// Built on request (the CMS's database is not reachable at build); the posts' read is cached by the CMS's tags.
const MAX = 50;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  await connection();
  if (!indexable()) return new Response("Not found", { status: 404 });
  const at = (path: string) => new URL(path, siteOrigin()).href;
  const posts = (await getLivePosts()).slice(0, MAX);
  const items = posts.map((p) => {
    const url = at(`/blog/${p.slug}`);
    return [
      "<item>",
      `<title>${esc(p.title)}</title>`,
      `<link>${url}</link>`,
      `<guid isPermaLink="true">${url}</guid>`,
      `<pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>`,
      p.excerpt ? `<description>${esc(p.excerpt)}</description>` : "",
      p.category ? `<category>${esc(p.category.name)}</category>` : "",
      p.image ? `<enclosure url="${esc(at(p.image.src))}" type="${p.image.src.endsWith(".png") ? "image/png" : p.image.src.endsWith(".webp") ? "image/webp" : "image/jpeg"}" length="0"/>` : "",
      "</item>",
    ].filter(Boolean).join("");
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>NEAR Blog</title><link>${at("/blog")}</link><description>Customer stories, reads and talks from across the NEAR ecosystem.</description><language>en</language>
<atom:link href="${at("/feed.xml")}" rel="self" type="application/rss+xml"/>
${posts[0] ? `<lastBuildDate>${new Date(posts[0].updatedAt ?? posts[0].publishedAt).toUTCString()}</lastBuildDate>` : ""}
${items.join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
}
