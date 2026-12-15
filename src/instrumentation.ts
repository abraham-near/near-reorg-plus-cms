// Runs once when a server process starts (Next's instrumentation hook). Warms the caches a deploy or restart empties: a few seconds after start
// the server asks itself for the pages that read the live figures, so Dune's query (5–20 s, lib/dune/figures.ts) and the CMS's newest posts are read
// before a visitor's request needs them. With getFigures' WAIT a visitor never waits on Dune anyway; this makes the figures they see live instead of
// the last saved read. Production server only: not in `next dev`, not during `next build`.
const WARM = ["/", "/chain-abstraction", "/solutions"];
const DELAY = 3_000;

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production" || process.env.NEXT_PHASE === "phase-production-build") return;
  const base = `http://127.0.0.1:${process.env.PORT || 3000}`;
  setTimeout(() => {
    for (const path of WARM) {
      const t0 = Date.now();
      fetch(base + path, { headers: { "x-warmup": "1" }, signal: AbortSignal.timeout(60_000) })
        .then(async (r) => { await r.arrayBuffer(); console.log(`[warmup] ${path} ${r.status} in ${Date.now() - t0} ms`); })
        .catch((e) => console.warn(`[warmup] ${path}: ${e instanceof Error ? e.message : e}`));
    }
  }, DELAY).unref?.();
}
