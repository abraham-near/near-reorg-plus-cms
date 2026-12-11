import "server-only";
// The tone of a post's cover (light or dark where the words go), so Post B sets ink words on a light photo and white ones on a dark photo.
// The CMS can set it by hand (Post.coverTone: "light" | "dark"); left on Auto (null) it is read from the picture (lib/image-tone.ts).
// A read is cached per picture and shape ("use cache", for as long as the cache keeps it): /cms/ files are named by their content's hash, so one URL
// never changes picture. A picture that cannot be fetched or read gives null (the cover keeps its dark treatment) and is tried again in a few minutes.
import { readFile } from "node:fs/promises";
import { join, normalize } from "node:path";
import { cacheLife } from "next/cache";
import { DARK_COVER, type CoverTone } from "@/lib/cover-tone";
import { readImageTone, type Shape, type ToneRead } from "@/lib/image-tone";
import { siteOrigin } from "@/lib/site";

const MAX_BYTES = 25 * 1024 * 1024;
const PUBLIC = join(process.cwd(), "public");

/** the picture's bytes: a file of public/ when it is there (local /cms uploads, the site's own pictures), else fetched (the bucket's redirect, a link) */
async function bytesOf(src: string): Promise<Buffer | null> {
  if (src.startsWith("/") && !src.startsWith("//")) {
    try {
      const path = normalize(join(PUBLIC, decodeURIComponent(src.split(/[?#]/)[0])));
      if (path.startsWith(PUBLIC + "/")) return await readFile(path);
    } catch { /* not a file of public/ (or a malformed path): fetch it */ }
  }
  // only the site's own pictures (a path, read from the site's origin: /cms/ redirects once to the bucket); never a URL the post links to,
  // so a cover can't make the server fetch another host
  if (!/^\/cms\/[\w.-]+$/.test(src)) return null;
  try {
    const origin = siteOrigin();
    let res = await fetch(new URL(src, origin), { signal: AbortSignal.timeout(8000), redirect: "manual" });
    const to = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (to) {
      const next = new URL(to, origin);
      if (next.protocol !== "https:" && next.origin !== origin.origin) return null;
      res = await fetch(next, { signal: AbortSignal.timeout(8000), redirect: "error" });
    }
    if (!res.ok || !res.body || Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return null;
    return await capped(res.body);
  } catch {
    return null;
  }
}

/** the stream's bytes, or null once they pass MAX_BYTES (the read stops there) */
async function capped(body: ReadableStream<Uint8Array>): Promise<Buffer | null> {
  const parts: Uint8Array[] = [];
  let total = 0;
  const reader = body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(parts);
    total += value.byteLength;
    if (total > MAX_BYTES) { await reader.cancel(); return null; }
    parts.push(value);
  }
}

/** one picture read as `shape`, cached; null when it could not be read */
export async function pictureTone(src: string, shape: Shape): Promise<ToneRead | null> {
  "use cache";
  const buf = await bytesOf(src);
  const read = buf ? await readImageTone(buf, shape) : null;
  cacheLife(read ? { stale: 86_400, revalidate: 30 * 86_400, expire: 365 * 86_400 } : { stale: 60, revalidate: 300, expire: 600 });   // a read for good; a miss again soon
  return read;
}

/**
 * A cover's tone: `set` (the CMS's choice) for the words and the header when there is one, else read from the picture: the landscape screen from
 * `src`, the portrait phone from `tall` (the post's 9:16 cut) or, without one, from `src` cut tall, the way the page shows it.
 */
export async function coverTone(src: string | null | undefined, tall: string | null | undefined, set: string | null | undefined): Promise<CoverTone> {
  if (set === "light" || set === "dark") return { text: set, nav: set, tallText: set, tallNav: set };
  if (!src) return DARK_COVER;
  const [wide, narrow] = await Promise.all([pictureTone(src, "wide"), pictureTone(tall || src, "tall")]);
  return { text: wide?.text ?? "dark", nav: wide?.top ?? "dark", tallText: narrow?.text ?? "dark", tallNav: narrow?.top ?? "dark" };
}
