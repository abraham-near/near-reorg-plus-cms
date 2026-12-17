import { CSP_REPORT_PATH } from "@/lib/csp";

// POST /api/csp-report: browsers report here what the Content-Security-Policy (src/lib/csp.ts) blocked, or would have blocked while it
// only reports. Each kind of report is logged once per server process (Railway's logs), as one short line: the directive, the address
// it refused (its origin only) and the page. Public and unauthenticated, as browsers send these on their own: the body is read up to
// 16 KB, nothing is stored, and the answer is always 204.

const MAX_BYTES = 16_000;
const MAX_SEEN = 500;
const seen = new Set<string>();

type Report = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");
/** an address as its origin (or the keyword the browser gives: inline, eval, data…), never its path or query */
function origin(v: string) {
  try { return new URL(v).origin; } catch { return v.slice(0, 40); }
}
function path(v: string) {
  try { return new URL(v).pathname.slice(0, 120); } catch { return ""; }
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
  for (const r of reports(json).slice(0, 20)) {
    const directive = str(r["effectiveDirective"] || r["effective-directive"] || r["violated-directive"]).split(" ")[0];
    const blocked = origin(str(r["blockedURL"] || r["blocked-uri"]));
    const page = path(str(r["documentURL"] || r["document-uri"]));
    const key = `${directive} ${blocked} ${page}`;
    if (seen.has(key) || seen.size >= MAX_SEEN) continue;
    seen.add(key);
    console.warn(`[csp] ${r["disposition"] === "enforce" ? "blocked" : "would block"} ${directive} ${blocked} on ${page} (${CSP_REPORT_PATH})`);
  }
  return done;
}
