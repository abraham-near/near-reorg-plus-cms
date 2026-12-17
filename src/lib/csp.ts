// A Content-Security-Policy for the site's pages, limited to what pages may frame (frame-src) and play (media-src): the second lock
// behind the body sanitizers (src/lib/blog/embeds.ts on the site, src/cms/lib/embeds.ts in the CMS). Scripts and styles stay out of it:
// a full policy is a separate project.
// Sent as Content-Security-Policy-Report-Only (the browser only reports, /api/csp-report logs it) until CSP_ENFORCE=true turns it on.
// Read by next.config.ts at build time, so a change to these variables needs a new deploy (Railway redeploys on a variable change).

/** the players a post may embed: the same hosts as the embeds' lists */
export const FRAME_HOSTS = ["https://www.youtube-nocookie.com", "https://player.vimeo.com", "https://lu.ma", "https://luma.com", "https://open.spotify.com", "https://w.soundcloud.com"];

export const CSP_REPORT_PATH = "/api/csp-report";

/** where /cms/… sends a file: the media bucket's address (ENDPOINT), path-style or with the bucket as a subdomain (src/cms/lib/bucket.ts) */
export function bucketOrigins(env: Record<string, string | undefined> = process.env): string[] {
  if (!env.ENDPOINT) return [];
  let url: URL;
  try { url = new URL(env.ENDPOINT); } catch { return []; }
  const out = [url.origin];
  if (env.BUCKET && env.BUCKET_FORCE_PATH_STYLE !== "true" && /^[a-z0-9.-]+$/.test(env.BUCKET)) out.push(`${url.protocol}//${env.BUCKET}.${url.host}`);
  return out;
}

export function cspPolicy(env: Record<string, string | undefined> = process.env): string {
  return [
    `frame-src 'self' ${FRAME_HOSTS.join(" ")}`,
    // the films in public/, the ones a page builds in memory (blob:), and the posts' videos, which /cms/ redirects to the bucket
    `media-src ${["'self'", "blob:", ...bucketOrigins(env)].join(" ")}`,
    `report-uri ${CSP_REPORT_PATH}`,
    "report-to csp",
  ].join("; ");
}

/** the headers next.config.ts adds to the site's pages */
export function cspHeaders(env: Record<string, string | undefined> = process.env) {
  return [
    { key: env.CSP_ENFORCE === "true" ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only", value: cspPolicy(env) },
    { key: "Reporting-Endpoints", value: `csp="${CSP_REPORT_PATH}"` },
  ];
}
