#!/usr/bin/env node
// Builds the Community hero's drawing (Figma 1440:82, "Fv3alt_intercambio 1", the Dec 7 review) into src/components/community/x/hero-art.ts:
//   node scripts/iso-community-hero.mjs <export.svg> [out.ts]
// iso-clean.mjs's job, plus what this drawing needs to be light and to move (the raw export is 310 KB, most of it dots and 30 000-unit shading masks):
//   - every dotted line / orbit (each dot exported as its own little circle path) becomes one path of zero-length subpaths with round caps, at the
//     dots' exact centres ("M x y h0" per dot): the same picture at a few % of the size;
//   - the orbit nodes (the black dots) are circles; the outer orbit's four are put exactly at 45° + k·90° of their ellipse so a quarter turn is seamless;
//   - the hub is split round its glass: hub-back (the base and the floor), a layer for the spheres sinking
//     through the glass (sink-XX, hidden), the inner sphere (<g data-n="inner">: it takes them in), then the glass front and the plumb line to the green sphere;
//   - each sphere (shadow, fill, masked shading, outline) becomes circles: <g data-n="NAME" data-c="x y r">, its contact shadow in <g data-n="shd-NAME">
//     just before it, the shading clipped by a circle;
//   - each glass arch (vidrio_XX) gets three extra paths: glow-XX (its top face, emerald, opacity 0), glint-XX (the green band's centre line, a short
//     light dash, opacity 0) and ride-XX (the top face's centre line, unpainted: the line a sphere rolls along);
//   - the eight riders, two a bridge (rider-XX-0/1, with their shadows rshd-XX-0/1), are drawn at the origin, hidden: the loop places them. The spheres drawn on the bridges
//     and the two small ones waiting on the lower platforms carry data-rider: the loop hides them and moves its own.
// The coordinates are rounded to 0.1 and the viewBox is cropped to the art (the export's frame is mostly empty paper above it).
import { readFileSync, writeFileSync } from "node:fs";

const [, , inp, out = "src/components/community/x/hero-art.ts"] = process.argv;
if (!inp) { console.error("usage: iso-community-hero.mjs <export.svg> [out.ts]"); process.exit(1); }
const src = readFileSync(inp, "utf8");
const P = "community-";

const r1 = (v) => { const r = Math.round(v * 10) / 10; return Object.is(r, -0) ? "0" : String(r); };
const nums = (d) => (d.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number);
const roundD = (d) => d.replace(/-?\d*\.\d+(?:e-?\d+)?|-?\d+(?:e-?\d+)?/g, (n) => r1(Number(n)));
/** a path element's attributes, without its id, rounded */
const clean = (el) => el.replace(/ id="[^"]*"/, "").replace(/ d="([^"]*)"/, (_, d) => ` d="${roundD(d)}"`).replace(/\n/g, "");
const pathsIn = (s) => [...s.matchAll(/<path [^>]*\/>/g)].map((m) => m[0]);
const attr = (el, k) => new RegExp(` ${k}="([^"]*)"`).exec(el)?.[1];
/** the whole <g id="…">…</g>, nested groups included */
function group(id, from = 0) {
  const i = src.indexOf(`<g id="${id}">`, from);
  if (i < 0) throw new Error("missing group " + id);
  const re = /<g[\s>]|<\/g>/g; re.lastIndex = i;
  let depth = 0, m;
  while ((m = re.exec(src))) { depth += m[0] === "</g>" ? -1 : 1; if (!depth) return src.slice(i, m.index + 4); }
  throw new Error("unclosed group " + id);
}

/** a dot path's dots: centre and radius of each subpath (each a little circle) */
function dots(d) {
  return d.split(/(?=M)/).map((sp) => {
    const n = nums(sp), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: (x1 - x0 + y1 - y0) / 4 };
  });
}
const isDots = (el) => attr(el, "fill") === "#111111";
function dotPath(el) {
  const ds = dots(attr(el, "d")), op = attr(el, "fill-opacity") ?? "1";
  if (ds.length === 1) return `<circle cx="${r1(ds[0].x)}" cy="${r1(ds[0].y)}" r="${r1(ds[0].r)}" fill="#111111"${op !== "1" ? ` fill-opacity="${op}"` : ""}/>`;
  const d = ds.map((p) => `M${r1(p.x)} ${r1(p.y)}h0`).join("");
  return `<path d="${d}" stroke="#111111" stroke-opacity="${op}" stroke-width="${r1(ds[0].r * 2)}" stroke-linecap="round"/>`;
}
const box = (d) => { const n = nums(d), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
const circleOf = (d) => { const b = box(d); return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, r: (b.x1 - b.x0 + b.y1 - b.y0) / 4 }; };

/* ── A2: the orbits. The outer one's four nodes go exactly on 45° + k·90° of their ellipse ── */
const a2 = pathsIn(group("A2_orbitas"));
const ell = (ds) => { const x = ds.map((p) => p.x), y = ds.map((p) => p.y);
  return { cx: (Math.min(...x) + Math.max(...x)) / 2, cy: (Math.min(...y) + Math.max(...y)) / 2, rx: (Math.max(...x) - Math.min(...x)) / 2, ry: (Math.max(...y) - Math.min(...y)) / 2 }; };
const ME = ell(dots(attr(a2.find((e) => attr(e, "id") === "Vector"), "d")));
const OE = ell(dots(attr(a2.find((e) => attr(e, "id") === "Vector_2"), "d")));
let A2 = "";
for (const el of a2) {
  const ds = dots(attr(el, "d"));
  if (ds.length === 1) {   // an outer node: snap it onto its 45° spot
    const a = Math.atan2((ds[0].y - OE.cy) / OE.ry, (ds[0].x - OE.cx) / OE.rx), q = Math.round((a - Math.PI / 4) / (Math.PI / 2)) * (Math.PI / 2) + Math.PI / 4;
    A2 += `<circle data-n="node-o" cx="${r1(OE.cx + OE.rx * Math.cos(q))}" cy="${r1(OE.cy + OE.ry * Math.sin(q))}" r="${r1(ds[0].r)}" fill="#111111"/>`;
  } else A2 += dotPath(el);
}
A2 = `<g data-n="A2_orbitas">${A2}</g>`;

/* ── spheres: shadow (#B8B3AD .35), fill, the masked shading (a huge rect less the light's circle), outline → circles ── */
const defs = [];
function sphereParts(g) {
  const shade = /<g mask="[^"]*">\s*(<path [^>]*\/>)/.exec(g)?.[1];
  const outside = pathsIn(g.replace(/<g id="Clip path group[\s\S]*?<\/g>\s*<\/g>/g, ""));
  const shadow = outside.find((e) => attr(e, "fill") === "#B8B3AD");
  const fill = outside.find((e) => attr(e, "fill") && attr(e, "fill") !== "#B8B3AD");
  const stroke = outside.find((e) => attr(e, "stroke") === "#111111");
  if (!shade || !fill || !stroke) throw new Error("not a sphere");
  const c = circleOf(attr(stroke, "d")), hole = circleOf(attr(shade, "d").split(/(?=M)/)[1]);
  return { c, hole, shadeFill: attr(shade, "fill"), shadeOp: attr(shade, "fill-opacity"), fillC: attr(fill, "fill"), shadow };
}
/** a sphere centred at (x, y) (the origin for the riders), its shading clipped by a circle of its own */
function sphereSvg(name, p, at = p.c, extra = "") {
  const { x, y } = at, r = p.c.r, id = `${P}clip-${name}`, hx = x + p.hole.x - p.c.x, hy = y + p.hole.y - p.c.y, hr = p.hole.r, b = r + 2;
  defs.push(`<clipPath id="${id}"><circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"/></clipPath>`);
  const sd = `M${r1(x - b)} ${r1(y - b)}h${r1(2 * b)}v${r1(2 * b)}h${r1(-2 * b)}z` +
    `M${r1(hx - hr)} ${r1(hy)}a${r1(hr)} ${r1(hr)} 0 1 0 ${r1(2 * hr)} 0a${r1(hr)} ${r1(hr)} 0 1 0 ${r1(-2 * hr)} 0z`;
  const circ = (a) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" ${a}/>`;
  return `<g data-n="${name}" data-c="${r1(x)} ${r1(y)} ${r1(r)}"${extra}>${circ(`fill="${p.fillC}"`)}` +
    `<path d="${sd}" fill-rule="evenodd" fill="${p.shadeFill}" fill-opacity="${p.shadeOp}" clip-path="url(#${id})"/>${circ('stroke="#111111" stroke-width="1.8"')}</g>`;
}
function sphere(name, gid, extra = "") {
  const p = sphereParts(group(gid));
  return (p.shadow ? `<g data-n="shd-${name}">${clean(p.shadow)}</g>` : "") + sphereSvg(name, p, p.c, extra);
}

/* ── the hub: base and floor, the inner sphere, the sinking layer, the glass front, the plumb line ── */
const hubAll = group("Group 261"), hubBase = group("Group 262"), innerG = group("Group 244");
const innerPaths = pathsIn(innerG);
const IN = circleOf(attr(innerPaths[innerPaths.length - 1], "d"));   // its outline, drawn last
const hubBack = `<g data-n="hub-back">${pathsIn(hubBase.replace(innerG, "")).map(clean).join("")}</g>`;
const innerSvg = `<g data-n="inner" data-c="${r1(IN.x)} ${r1(IN.y)} ${r1(IN.r)}">${innerPaths.map(clean).join("")}</g>`;
const front = pathsIn(hubAll.replace(hubBase, ""));
const plumb = front.find((e) => attr(e, "id") === "Vector_18");
const glass = front.filter((e) => e !== plumb);
// the lid: the glass's top ellipse (its outline, Vector_23 in the export); its centre is where the riders sink
const lb = box(attr(glass.find((e) => attr(e, "id") === "Vector_23"), "d"));
const LID = { x: (lb.x0 + lb.x1) / 2, y: (lb.y0 + lb.y1) / 2 };

/* ── B: the platforms (their dotted top rings as dots) ── */
const B = `<g data-n="B_plataformas">${pathsIn(group("B_plataformas")).map((e) => (isDots(e) ? dotPath(e) : clean(e))).join("")}</g>`;

/* ── A3: the arches' construction dots; its two nodes sit on the middle orbit and sway along it ── */
const A3 = `<g data-n="A3_construccion_arcos">${pathsIn(group("A3_construccion_arcos")).map((e) => {
  const p = dotPath(e); return p.startsWith("<circle") && !p.includes("fill-opacity") ? p.replace("<circle", '<circle data-n="node-m"') : p;
}).join("")}</g>`;

/* ── C: the arches, with glow / glint / ride added to each glass ── */
/** a closed "M A C C L C C L Z" ribbon: its two long edges as point lists (7 points each), the second reversed so both run A's way */
function ribbon(d) {
  const segs = d.match(/[MCLZ][^MCLZ]*/g).map((s) => ({ c: s[0], n: nums(s) }));
  const pts = (i, j) => segs.slice(i, j).flatMap((s) => { const o = []; for (let k = 0; k < s.n.length; k += 2) o.push([s.n[k], s.n[k + 1]]); return o; });
  const e1 = pts(0, 3), e2 = pts(3, 6).reverse();
  if (e1.length !== 7 || e2.length !== 7) throw new Error("not a ribbon: " + d.slice(0, 60));
  return [e1, e2];
}
const isRibbon = (d) => /^M[^MCLZ]*C[^MCLZ]*C[^MCLZ]*L[^MCLZ]*C[^MCLZ]*C[^MCLZ]*(L[^MCLZ]*)?Z?$/.test(d.replace(/\s+/g, " ").trim());
const mid = ([a, b]) => a.map((p, i) => [(p[0] + b[i][0]) / 2, (p[1] + b[i][1]) / 2]);
const curve = (p) => `M${r1(p[0][0])} ${r1(p[0][1])}C${p.slice(1, 4).flat().map(r1).join(" ")} ${p.slice(4).flat().map(r1).join(" ")}`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const HUB = [LID.x, LID.y];
const RIDE = {};
let C = group("C_arcos");
for (const k of ["WC", "NC", "CE", "CS"]) {
  const g = group(`vidrio_${k}`), els = pathsIn(g);
  const fills = els.filter((e) => attr(e, "fill") === "#00DC8D" && isRibbon(attr(e, "d")));
  const top = fills.find((e) => Number(attr(e, "fill-opacity")) >= 0.1 && Number(attr(e, "fill-opacity")) < 0.5);
  const band = fills.find((e) => attr(e, "fill-opacity") === "0.9");
  if (!top || !band) throw new Error(`vidrio_${k}: top ${!!top}, band ${!!band}`);
  let ride = mid(ribbon(attr(top, "d")));
  if (dist(ride[0], HUB) < dist(ride[6], HUB)) ride = ride.reverse();   // 0 = the platform end, 1 = the hub end
  let glint = mid(ribbon(attr(band, "d")));
  if (dist(glint[0], ride[0]) > dist(glint[6], ride[0])) glint = glint.reverse();
  RIDE[k] = ride;
  const glow = `<path data-n="glow-${k}" d="${roundD(attr(top, "d"))}" fill="#00DC8D" opacity="0"/>`;
  const glintEl = `<path data-n="glint-${k}" d="${curve(glint)}" pathLength="100" stroke="#E9FFF5" stroke-width="5" stroke-linecap="round" stroke-dasharray="9 300" opacity="0"/>`;
  const rideEl = `<path data-n="ride-${k}" d="${curve(ride)}"/>`;
  const body = g.replace(/<g id="[^"]*">/g, "<g>").replace(/<path [^>]*\/>/g, (e) => clean(e) + (e === top ? glow : ""));
  C = C.replace(g, body.replace(/^<g>/, `<g data-n="vidrio_${k}">`).replace(/<\/g>$/, `${glintEl}${rideEl}</g>`));
}
C = C.replace(/<g id="(abrazadera\w*)">/g, '<g data-n="$1">').replace(/<g id="[^"]*">/g, "<g>").replace(/<g>/, '<g data-n="C_arcos">')
  .replace(/<path [^>]*\/>/g, (e) => (e.includes(" id=") ? clean(e) : e)).replace(/\n/g, "");

/* ── D: the spheres. Big ones rest on the platforms; the bridge ones and the two small waiting ones are the drawing's riders ── */
const D = `<g data-n="D_esferas">` +
  sphere("big-nw", "Group 273") + sphere("big-se", "Group 275") + sphere("small-se", "Group 276", " data-rider") +
  sphere("big-sw", "Group 281") + sphere("small-sw", "Group 282", " data-rider") +
  sphere("on-WC", "Group 274", " data-rider") + sphere("on-NC", "Group 277", " data-rider") + sphere("on-CE", "Group 278_2", " data-rider") +
  sphere("on-CS", "Group 280", " data-rider") + sphere("on-CE2", "Group 279", " data-rider") + `</g>`;
const NE = sphere("big-ne", "Group 278");

/* ── the riders: one per bridge, drawn at the origin (the loop places them), a waiting shadow each; and their copies inside the glass ── */
const small = sphereParts(group("Group 282"));
const sb = box(attr(small.shadow, "d"));
const SHD = { dx: (sb.x0 + sb.x1) / 2 - small.c.x, dy: (sb.y0 + sb.y1) / 2 - small.c.y, rx: (sb.x1 - sb.x0) / 2, ry: (sb.y1 - sb.y0) / 2 };
const O = { x: 0, y: 0 };
const KS = ["WC", "NC", "CE", "CS"].flatMap((k) => [`${k}-0`, `${k}-1`]);   // two riders a bridge, half a trip apart
const riderSvg = (pre) => KS.map((k) => sphereSvg(`${pre}-${k}`, small, O, ' opacity="0"')).join("");
const RIDERS = `<g data-n="riders">${KS.map((k) =>
  `<ellipse data-n="rshd-${k}" cx="${r1(SHD.dx)}" cy="${r1(SHD.dy)}" rx="${r1(SHD.rx)}" ry="${r1(SHD.ry)}" fill="#B8B3AD" fill-opacity="0.35" opacity="0"/>`).join("")}${riderSvg("rider")}</g>`;
const SINK = `<g data-n="sinking">${riderSvg("sink")}</g>`;
// where the two lower platforms' small spheres wait, from the platform end of their bridge. The upper platforms have no room beside their bridge's foot
// (the big sphere and the clamp fill it): theirs wait on the foot itself (null: the loop puts it where it starts to roll)
const wait = (sph, k) => [sph.c.x - RIDE[k][0][0], sph.c.y - RIDE[k][0][1]];
const WAIT = { CS: wait(small, "CS"), CE: wait(sphereParts(group("Group 276")), "CE"), WC: null, NC: null };

/* ── the green sphere ── */
const green = `<g data-n="green">${pathsIn(group("Group 243")).map(clean).join("")}</g>`;

const svg = A2 + hubBack + SINK + innerSvg + `<g data-n="hub-front">${glass.map(clean).join("")}${clean(plumb)}</g>` + B + A3 + NE + C + D + RIDERS + green +
  `<defs>${defs.join("")}</defs>`;
// the crop: the art's own extent (the outer orbit below, the green sphere above), a little paper round it
const VB = { x: 8, y: 432, w: 1450, h: 1052 };
const pt = ([x, y]) => `[${r1(x)}, ${r1(y)}]`;
const head = `// Generated by scripts/iso-community-hero.mjs from the Figma export of 1440:82 (Fv3alt_intercambio 1, Dec 7); edit in Figma and re-run, don't hand-edit.\n`;
const ts = head + `export const ART = { x: ${VB.x}, y: ${VB.y}, w: ${VB.w}, h: ${VB.h}, svg: ${JSON.stringify(svg)} } as const;\n` +
  `/** the outer orbit (its four nodes glide along it) */\nexport const ORBIT = { cx: ${r1(OE.cx)}, cy: ${r1(OE.cy)}, rx: ${r1(OE.rx)}, ry: ${r1(OE.ry)} } as const;\n` +
  `/** the middle orbit (the arches' two construction nodes sway along it) */\nexport const MID = { cx: ${r1(ME.cx)}, cy: ${r1(ME.cy)}, rx: ${r1(ME.rx)}, ry: ${r1(ME.ry)} } as const;\n` +
  `/** the riders' radius; the lid's centre (where they sink); the inner sphere (where they end) */\nexport const RIDER_R = ${r1(small.c.r)};\n` +
  `export const LID_C = ${pt([LID.x, LID.y])} as const;\nexport const INNER = { x: ${r1(IN.x)}, y: ${r1(IN.y)}, r: ${r1(IN.r)} } as const;\n` +
  `/** where each bridge's rider waits, from the platform end of its ride line (null: on the bridge's foot) */\nexport const WAIT = { ${Object.entries(WAIT).map(([k, v]) => `${k}: ${v ? pt(v) : "null"}`).join(", ")} } as const;\n`;
writeFileSync(out, ts);
console.log(`${out}: ${(ts.length / 1024).toFixed(1)} KB (from ${(src.length / 1024).toFixed(1)} KB)`);
console.log({ LID, IN, WAIT, ride0: Object.fromEntries(Object.entries(RIDE).map(([k, v]) => [k, [v[0], v[6]]])) });
