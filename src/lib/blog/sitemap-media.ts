import type { MetadataRoute } from "next";
import type { SitemapMedia } from "@/lib/blog/posts";
import { OG_IMAGE } from "@/lib/site";

// Next writes these values into the XML as they are: titles and links are escaped here ("R&D" would break the file)
const xml = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

/** a post's pictures and video as sitemap entries, every address absolute */
export function mediaEntry(m: SitemapMedia | undefined, at: (path: string) => string): Pick<MetadataRoute.Sitemap[number], "images" | "videos"> {
  if (!m) return {};
  const v = m.video;
  return {
    ...(m.images.length ? { images: m.images.map((src) => xml(at(src))) } : {}),
    ...(v ? { videos: [{
      title: xml(v.title.slice(0, 100)), description: xml(v.description.slice(0, 2048)), thumbnail_loc: xml(at(v.thumbnail ?? OG_IMAGE.url)),
      ...(v.content ? { content_loc: xml(at(v.content)) } : {}), ...(v.player ? { player_loc: xml(v.player) } : {}),
      ...(v.duration ? { duration: v.duration } : {}), publication_date: v.publishedAt,
    }] } : {}),
  };
}
