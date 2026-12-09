// The ruled grid's two rules, checked on the running dev server in headless Chrome at 1440×900 (reduced motion, so every row is in place):
//   1 no doubled lines: two rows that meet must overlap by one rule (components/ui: every row is a closed box pulled up by one rule's width);
//     two drawn rules side by side, one row's bottom on the next row's top, read as one thick line;
//   2 no bare paper inside the grid: between two rows of the grid there is a spacer row, never an empty band of paper. A space with content in it
//     (a hero, a section that lives off the grid) is not a gap, nor is the room round a dark band (it is off the grid).
// Exit code 1 if anything is found.
//
//   npm run check:grid                  the final pages (src/app/(site)/index/pages.ts) and the Stack's pages
//   npm run check:grid -- /economics    one or more paths
//
// BASE (default http://localhost:3300) is the server to read from; CHROME the browser binary (default: Google Chrome on macOS).
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3300";
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const finals = [...readFileSync(new URL("../src/app/(site)/index/pages.ts", import.meta.url), "utf8").matchAll(/href: "(\/[^"]*)"/g)].map((m) => m[1])
  .filter((p) => p !== "/this-page-does-not-exist");
// known, with their reason: reported, not failed
const KNOWN = {
  "/": "the home (components/v7) is Lawrence's: coordinate with him before changing it",
};
const paths = process.argv.slice(2).length ? process.argv.slice(2) : [...new Set([...finals, "/chain-abstraction", "/quantum-security", "/brand"])];

// runs in the page: the grid's rows, their rules, and what lies between them
const PROBE = `(() => {
  const RULED = '.ui-row, .ui-steps, .l-row';
  const off = (e) => e.closest('.ui-dark-band, .ui-off-grid, [data-nav-tone="dark"], footer, header, nav');
  const box = (e) => { const r = e.getBoundingClientRect(); return { t: r.top + scrollY, b: r.bottom + scrollY }; };
  const name = (e) => (e.className + '').split(' ').filter((c) => c && !/^is-|^ui-row--/.test(c)).slice(0, 2).join('.') || e.tagName.toLowerCase();
  // a row's rules: borders (components/ui) or the homepage grid's pseudo-elements (::before, a 1 px line along the top; ::after, the sides)
  const shown = (e, p) => { const pc = getComputedStyle(e, p); return pc.content !== 'none' && pc.display !== 'none' ? pc : null; };
  const ruleOf = (e, side) => {
    const c = getComputedStyle(e), w = parseFloat(side === 'top' ? c.borderTopWidth : c.borderBottomWidth);
    if (w > 0 && c.borderTopStyle !== 'none') return w;
    const before = shown(e, '::before');
    if (side === 'top' && before && parseFloat(before.height) <= 2 && parseFloat(before.top) === 0) return parseFloat(before.height);
    for (const p of ['::before', '::after']) { const pc = shown(e, p); if (pc && parseFloat(side === 'top' ? pc.borderTopWidth : pc.borderBottomWidth) > 0) return 1; }
    return 0;
  };
  const sides = (e) => { const c = getComputedStyle(e), after = shown(e, '::after'); return parseFloat(c.borderLeftWidth) > 0 || !!(after && parseFloat(after.borderLeftWidth) > 0); };
  const rows = [...document.querySelectorAll(RULED)].filter((e) => e.getBoundingClientRect().height > 0 && !off(e))
    .filter((e) => !e.parentElement.closest(RULED))   // outermost rows only
    .map((e) => ({ e, ...box(e), n: name(e), top: ruleOf(e, 'top'), bottom: ruleOf(e, 'bottom'), sides: sides(e) }))
    .filter((r) => r.top || r.bottom || r.sides)   // a row that draws no line (a hero, a block off the grid) is not on the grid
    .sort((a, b) => a.t - b.t);
  const dark = [...document.querySelectorAll('.ui-dark-band, [data-nav-tone="dark"]')].map(box);
  const leaves = [...document.querySelectorAll('h1,h2,h3,h4,p,li,a,button,img,svg,canvas,video,picture,figure,table')]
    .filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0 && getComputedStyle(e).visibility !== 'hidden'; }).map(box);
  const found = [];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    if (b.t < a.b - 2) continue;   // overlapping rows (nested layouts): not neighbours
    const gap = b.t - a.b;
    if (Math.abs(gap) < 0.5 && a.bottom > 0 && b.top > 0) found.push('doubled line at y ' + Math.round(a.b) + ': ' + a.n + ' | ' + b.n);
    if (gap > 8 && !dark.some((d) => d.t < b.t && d.b > a.b) && !leaves.some((l) => l.b > a.b + 1 && l.t < b.t - 1))
      found.push('bare paper, ' + Math.round(gap) + ' px at y ' + Math.round(a.b) + ': ' + a.n + ' | ' + b.n);
  }
  return found;
})()`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9600 + Math.floor(Math.random() * 300);
const profile = mkdtempSync(join(tmpdir(), "check-grid-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--window-size=1440,900", "--hide-scrollbars", "about:blank"]);
let failed = 0;
try {
  let tabs;
  for (let i = 0; i < 50 && !tabs; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(200); } }
  if (!tabs) throw new Error(`Chrome did not start (CHROME=${CHROME})`);
  const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  for (const path of paths) {
    await send("Page.navigate", { url: new URL(path, BASE).href });
    await sleep(6000);
    const r = await send("Runtime.evaluate", { expression: PROBE, returnByValue: true });
    const found = r.result.result.value;
    if (!Array.isArray(found)) { console.log(`?  ${path}  could not be read`); failed++; continue; }
    const known = found.length && KNOWN[path];
    console.log(`${!found.length ? "✓" : known ? "⚠" : "✗"}  ${path}${known ? `  (known: ${known})` : ""}`);
    for (const f of found) console.log(`     ${f}`);
    if (!known) failed += found.length;
  }
  ws.close();
} finally {
  chrome.kill();
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.exit(failed ? 1 : 0);
