import "server-only";
import { db } from "../db";

// Whether /blog/<slug> shows a post, asked by src/proxy.ts before the page renders. The page itself cannot answer 404 in production: Next
// has already sent the route's prerendered shell, so its notFound() would be a 200 with noindex (a soft 404). The proxy rewrites an unknown
// slug to the global not-found page instead, which answers a real 404 (Dec 9).
// Live as getLivePost reads it: PUBLISHED, PUBLIC or UNLISTED, and its publish time reached. One indexed lookup per slug, remembered for a
// short while in this process (both answers), so a crawler or a busy post does not query the database on every request; a post published
// a moment ago shows within NO_TTL at worst. When the database cannot be reached the answer is "live": the page then decides, as before.
const YES_TTL = 60_000;
const NO_TTL = 15_000;
const MAX = 2000;
const seen = new Map<string, { live: boolean; until: number }>();

export async function isLiveSlug(slug: string): Promise<boolean> {
  const now = Date.now();
  const hit = seen.get(slug);
  if (hit && hit.until > now) return hit.live;
  try {
    const p = await db.post.findFirst({ where: { slug, status: "PUBLISHED" }, select: { publishedAt: true } });
    const live = !!p && (!p.publishedAt || p.publishedAt.getTime() <= now);
    if (seen.size >= MAX) seen.clear();
    seen.set(slug, { live, until: now + (live ? YES_TTL : NO_TTL) });
    return live;
  } catch {
    return true;
  }
}
