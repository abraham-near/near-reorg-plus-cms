// What a post body may embed, checked again on the site's side: the site does not import the CMS (src/cms/lib/embeds.ts writes
// these rules there), and a stored body is never trusted as markup. tests/embed-cases.ts keeps the two copies in step.
//   iframe — a player from EMBED_HOSTS; YouTube always in privacy mode (www.youtube.com players of older posts are rewritten)
//   video  — a file of our own media library, as its site-relative "/cms/<name>.mp4|webm" path (poster: a library image)
import { siteOrigin } from "@/lib/site";

export const EMBED_HOSTS = new Set(["www.youtube-nocookie.com", "player.vimeo.com", "lu.ma", "luma.com", "open.spotify.com", "w.soundcloud.com"]);

const YT_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"]);
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com"]);
const SPOTIFY_KINDS = new Set(["track", "album", "playlist", "episode", "show", "artist"]);
const SOUNDCLOUD_HOSTS = new Set(["soundcloud.com", "www.soundcloud.com", "m.soundcloud.com"]);

/** "90", "90s", "1m30s", "1h2m3s" → seconds */
function seconds(value: string | null): number | null {
  if (!value) return null;
  if (/^\d+$/.test(value)) return Number(value);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value);
  if (!m || !(m[1] || m[2] || m[3])) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}
function youtube(id: string | undefined, url: URL): string | null {
  if (!id || !/^[\w-]{11}$/.test(id) || id === "videoseries") return null;
  const start = seconds(url.searchParams.get("start") ?? url.searchParams.get("t"));
  return `https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ""}`;
}
function vimeo(id: string | undefined, hash: string | null | undefined): string | null {
  if (!id || !/^\d+$/.test(id)) return null;
  const h = hash && /^[0-9a-f]+$/i.test(hash) ? hash : null;
  return `https://player.vimeo.com/video/${id}${h ? `?h=${h}` : ""}`;
}
function soundcloud(target: string | null): string | null {
  if (!target) return null;
  let inner: URL;
  try { inner = new URL(target); } catch { return null; }
  const ok = inner.protocol === "https:" && (SOUNDCLOUD_HOSTS.has(inner.hostname) || inner.hostname === "api.soundcloud.com") && !inner.search && !inner.hash;
  return ok ? `https://w.soundcloud.com/player/?url=${encodeURIComponent(inner.href)}` : null;
}

/** an iframe's src → the player to show (the CMS's stored form), or null to drop it */
export function embedSrc(input: string | null | undefined): string | null {
  if (!input) return null;
  let url: URL;
  try { url = new URL(input.trim()); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be") return parts.length === 1 ? youtube(parts[0], url) : null;
  if (YT_HOSTS.has(host)) {
    if (url.pathname === "/watch") return youtube(url.searchParams.get("v") ?? undefined, url);
    if (parts.length === 2 && ["embed", "shorts", "live"].includes(parts[0]!)) {
      const list = url.searchParams.get("list");
      if (parts[1] === "videoseries") return parts[0] === "embed" && list && /^[\w-]+$/.test(list) ? `https://www.youtube-nocookie.com/embed/videoseries?list=${list}` : null;
      return youtube(parts[1], url);
    }
    return null;
  }
  if (host === "player.vimeo.com") return parts.length === 2 && parts[0] === "video" ? vimeo(parts[1], url.searchParams.get("h")) : null;
  if (VIMEO_HOSTS.has(host)) {
    if (parts.length === 1) return vimeo(parts[0], url.searchParams.get("h"));
    if (parts.length === 2 && /^\d+$/.test(parts[0]!)) return vimeo(parts[0], parts[1]);
    if (parts.length === 3 && parts[0] === "channels") return vimeo(parts[2], null);
    return null;
  }
  if (host === "open.spotify.com") {
    let path = parts;
    if (path[0]?.startsWith("intl-")) path = path.slice(1);
    if (path[0] === "embed") path = path.slice(1);
    const [kind, id] = path;
    return path.length === 2 && SPOTIFY_KINDS.has(kind!) && /^[A-Za-z0-9]+$/.test(id!) ? `https://open.spotify.com/embed/${kind}/${id}` : null;
  }
  if (SOUNDCLOUD_HOSTS.has(host)) return parts.length >= 1 && parts.length <= 3 && parts.every((p) => /^[\w-]+$/.test(p)) ? soundcloud(`https://soundcloud.com/${parts.join("/")}`) : null;
  if (host === "w.soundcloud.com") return url.pathname === "/player/" || url.pathname === "/player" ? soundcloud(url.searchParams.get("url")) : null;
  if (host === "lu.ma" || host === "luma.com") return url.href;
  return null;
}

const OWN_FILE = { video: /^\/cms\/[A-Za-z0-9_-]+\.(mp4|webm)$/, image: /^\/cms\/[A-Za-z0-9_-]+\.(jpe?g|png|webp|avif|gif)$/ } as const;

/** the addresses the site is served from (SITE_ORIGIN, CMS_ORIGIN, Railway's domain: the same as src/lib/site.ts) */
export function ownOrigins(): string[] {
  const out = new Set([siteOrigin().origin]);
  for (const v of [process.env.CMS_ORIGIN, process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : ""]) {
    if (!v) continue;
    try { out.add(new URL(v).origin); } catch { /* next */ }
  }
  return [...out];
}

/** a file of our own media library as its "/cms/…" path (a full link to it on one of our addresses too), or null */
export function ownMediaPath(input: string | null | undefined, kind: keyof typeof OWN_FILE, origins: readonly string[] = ownOrigins()): string | null {
  if (!input) return null;
  const value = input.trim();
  if (OWN_FILE[kind].test(value)) return value;
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  if (url.search || url.hash || url.username || url.password || !origins.includes(url.origin)) return null;
  return OWN_FILE[kind].test(url.pathname) ? url.pathname : null;
}
