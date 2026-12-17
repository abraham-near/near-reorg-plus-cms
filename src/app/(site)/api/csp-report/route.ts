import { CSP_REPORT_PATH } from "@/lib/csp";

// POST /api/csp-report: browsers report here what the Content-Security-Policy (src/lib/csp.ts) blocked, or would have blocked while it
// only reports. Each kind of report is logged once per server process (Railway's logs), as one short line: the directive, the address
// it refused (its origin only) and the page. Public and unauthenticated, as browsers send these on their own: the body is read up to
// 16 KB, nothing is stored, and the answer is always 204. Anyone can post here, so a report is only ever logged as known directive
// names and cleaned, bounded text (no line breaks or control characters to forge log lines with), and the memory of what was already
// logged starts over every hour: filling it can only quiet the log for the rest of that hour.

const MAX_BYTES = 16_000;
const MAX_SEEN = 500;
const WINDOW_MS = 60 * 60 * 1000;
let seen = new Set<string>();
let windowStart = Date.now();
const DIRECTIVE = /^[a-z-]{1,40}$/;

type Report = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");
/** printable text only, bounded: what a report says can never break or forge a log line */
const clean = (v: string, max: number) => v.replace(/[^\x21-\x7e]/g, "").slice(0, max);
/** an address as its origin (or the keyword the browser gives: inline, eval, data…), never its path or query */
function origin(v: string) {
  try { const u = new URL(v); return clean(u.protocol === "http:" || u.protocol === "https:" ? u.origin : u.protocol, 80); } catch { return clean(v, 20); }
}
function path(v: string) {
  try { return clean(new URL(v).pathname, 120); } catch { return ""; }
}

/** the reports in either format: the old report-uri one ({"csp-report": {...}}) or the Reporting API's ([{type, body}]) */
function reports(json: unknown): Report[] {
  if (Array.isArray(json)) return json.flatMap((r) => (r && typeof r === "object" && (r as Report).type === "csp-violation" && typeof (r as Report).body === "object" ? [(r as Report).body as Report] : []));
  const one = json && typeof json === "object" ? (json as Report)["csp-report"] : null;
  return one && typeof one === "object" ? [one as Report] : [];
}

export async function POST(req: Request) {
  const done = new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  const length = Number(req.headers.get("content-length") || 0);
  if (!length || length > MAX_BYTES) return done;
  let json: unknown;
  try { json = JSON.parse((await req.text()).slice(0, MAX_BYTES)); } catch { return done; }
  if (Date.now() - windowStart > WINDOW_MS) { seen = new Set(); windowStart = Date.now(); }
  for (const r of reports(json).slice(0, 20)) {
    const directive = str(r["effectiveDirective"] || r["effective-directive"] || r["violated-directive"]).split(" ")[0];
    if (!DIRECTIVE.test(directive)) continue;
    const blocked = origin(str(r["blockedURL"] || r["blocked-uri"]));
    const page = path(str(r["documentURL"] || r["document-uri"]));
    const key = `${directive} ${blocked} ${page}`;
    if (seen.has(key) || seen.size >= MAX_SEEN) continue;
    seen.add(key);
    console.warn(`[csp] ${r["disposition"] === "enforce" ? "blocked" : "would block"} ${directive} ${blocked} on ${page} (${CSP_REPORT_PATH})`);
  }
  return done;
}
